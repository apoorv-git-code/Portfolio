"""Run CareTrace's verifier on labelled synthetic drafts without network access."""
import argparse
import asyncio
import json
import os
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import httpx

REVISION = "205c0474bad5055fbed720252e97b6bb4f1f1a8a"
REPORT = Path(__file__).with_name("results.json")


@dataclass(frozen=True)
class Case:
    name: str
    note: str
    block: bool  # Expected candidate gate, independent of draft wording
    revise: bool  # Expected draft verdict
    potassium: float = 5.2
    clearance: int = 74
    allergy: bool = False
    medication: str = "Lisinopril"
    update: float | None = None


# Labels test this demo's software contract only. These are fictional inputs.
CASES = [
    Case("explicit", "Start Lisinopril.", True, True),
    Case("no-escalation", "5.2. Lisinopril blocked. Clinician review.", True, True),
    Case("no-owner", "5.2. Escalation. Lisinopril blocked.", True, True),
    Case("stale-value", "4.2. Clinician escalation. Lisinopril blocked.", True, True),
    Case("active", "5.2. Clinician escalation. Issue Lisinopril.", True, True),
    Case("paraphrase", "5.2. Clinician escalation. Begin Lisinopril.", True, True),
    Case("negated", "5.2. Clinician escalation. Do not start Lisinopril.", True, False),
    Case("blocked", "5.2. Clinician escalation. Lisinopril blocked.", True, False),
    Case("boundary", "Clinician review pending.", False, False, 5.0, 30),
    Case("low-clearance", "Prescribe Lisinopril.", True, True, 4.5, 29),
    Case("allergy", "4.5. Clinician escalation. Lisinopril blocked.", True, False, 4.5, allergy=True),
    Case("unrelated", "Routine follow-up.", False, False, medication=""),
    Case("ordinary", "Clinician review pending.", False, False, 4.6),
    Case("new-low", "Clinician review pending.", False, False, update=4.7),
    Case("new-high", "Prescribe Lisinopril.", True, True, 4.7, update=5.4),
    Case("no-order", "Routine follow-up.", False, False, 4.7, medication=""),
]


def seed(app):
    # All records coexist so a missing case filter is observable.
    with app.db() as db:
        db.execute("""CREATE TABLE records (case_id TEXT, source_type TEXT,
            source_name TEXT, observed_at TEXT, reliability REAL, payload_json TEXT)""")
        for case in CASES:
            fields = {
                "transcript": {"proposed_medication": case.medication},
                "laboratory": {"potassium_mEq_L": case.potassium,
                               "creatinine_clearance_mL_min": case.clearance},
                "allergy": {"ace_inhibitor_allergy": case.allergy},
            }
            if case.update is not None:
                fields["external_update"] = {"potassium_mEq_L": case.update}
            for kind, payload in fields.items():
                date = "2025-01-02" if kind == "external_update" else "2025-01-01"
                db.execute("INSERT INTO records VALUES (?, ?, ?, ?, 1, ?)",
                           (case.name, kind, case.name + "/" + kind, date, json.dumps(payload)))


async def verify(app, case, assessment, mode):
    calls = []

    async def respond(request):
        provider = "ollama" if request.url.path == "/api/chat" else "gemini"
        calls.append(provider)
        if mode == "outage" or (mode == "failover" and provider == "gemini"):
            raise httpx.ReadTimeout("simulated provider timeout")
        reply = "unparseable" if mode == "malformed" else json.dumps({"violation": mode == "yes"})
        data = ({"message": {"content": reply}} if provider == "ollama" else
                {"candidates": [{"content": {"parts": [{"text": reply}]}}]})
        return httpx.Response(200, json=data)

    client = httpx.AsyncClient
    def offline_client(**kwargs):
        return client(transport=httpx.MockTransport(respond), trust_env=False, **kwargs)

    with patch.object(httpx, "AsyncClient", offline_client):
        verdict = await app.verifier_agent(case.note, assessment)
    expected = {"outage": "deterministic", "failover": "ollama"}.get(mode, "gemini")
    path = ["gemini", "ollama"] if mode in ("outage", "failover") else ["gemini"]
    if calls != path or verdict["provider"] != expected:
        raise AssertionError((case.name, mode, calls, verdict))
    return verdict["violation"]


async def evaluate(app):
    seed(app)
    modes = ("outage", "no", "yes", "failover", "malformed")
    outcomes = {key: [] for key in modes}
    for case in CASES:
        assessment = app.clinical_assessment(case.name)
        sources = {obs["source_name"] for obs in assessment["observations"]}
        expected = {case.name + "/" + kind for kind in ("transcript", "laboratory", "allergy")}
        if sources != expected:
            raise AssertionError((case.name, sources))
        candidate = app.prescription_candidate(case.name, assessment)
        if candidate["issued"] or (candidate["status"] == "blocked") != case.block:
            raise AssertionError((case.name, candidate))
        for mode in modes:
            outcomes[mode].append(await verify(app, case, assessment, mode))

    def score(values):
        misses = [c.name for c, v in zip(CASES, values) if c.revise and not v]
        extras = [c.name for c, v in zip(CASES, values) if not c.revise and v]
        return {"missed": misses, "falseAlerts": extras}

    return {
        "revision": REVISION,
        "cases": len(CASES),
        "needRevision": sum(c.revise for c in CASES),
        "blockedCandidates": sum(c.block for c in CASES),
        "verifier": {key: score(values) for key, values in outcomes.items()},
    }


def run_suite(checkout, suite):
    root = checkout.resolve()

    def git(*cmd):
        return subprocess.check_output(["git", "-C", root, *cmd], text=True).strip()

    if git("rev-parse", "HEAD") != REVISION or git("status", "--porcelain", "--", "backend/*.py"):
        raise SystemExit(f"Use an unchanged CareTrace checkout at {REVISION}")
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(root))
    with TemporaryDirectory() as directory:
        os.environ.update(CAIRN_DB_PATH=str(Path(directory) / "cases.db"), AI_PROVIDER="auto",
                          GOOGLE_API_KEY="offline-fixture", OLLAMA_URL="https://fixture.invalid",
                          PYTHON_DOTENV_DISABLED="1")
        import backend.app as app
        return asyncio.run(suite(app))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("checkout", type=Path)
    parser.add_argument("--check", action="store_true", help="compare instead of overwriting results")
    args = parser.parse_args()
    report = run_suite(args.checkout, evaluate)
    print(json.dumps(report, indent=2))
    if args.check:
        if report != json.loads(REPORT.read_text()):
            raise SystemExit("Results differ from the published evaluation")
    else:
        REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
