"""Optional local-only Ollama benchmark on the same labelled CareTrace drafts."""
import argparse
import json
import re
import statistics
import time
from pathlib import Path
from unittest.mock import patch

import httpx

from evaluate import CASES, REVISION, evaluate, run_suite

HOST = "http://127.0.0.1:11434"
MODEL = "llama3.2:3b"
OUTPUT = Path(__file__).with_name("ollama.json")


def raw_flag(text):
    # Mirror the pinned verifier's parsing before its evidence check.
    try:
        return json.loads(re.search(r"\{.*\}", text, re.S).group(0)).get("violation") is True
    except (AttributeError, json.JSONDecodeError):
        return text.lower().startswith("yes")


async def run(app):
    offline = await evaluate(app)
    app.AI_PROVIDER = "ollama"
    app.OLLAMA_MODEL = MODEL
    app.OLLAMA_URL = HOST
    app.GOOGLE_API_KEY = ""
    rows = []
    async with httpx.AsyncClient(trust_env=False, timeout=120) as client:
        info = (await client.get(HOST + "/api/tags")).raise_for_status().json()
        digest = next(m["digest"] for m in info["models"] if m["name"] == MODEL)
        version = (await client.get(HOST + "/api/version")).raise_for_status().json()["version"]
        for case in CASES:
            assessment = app.clinical_assessment(case.name)
            row = {"id": case.name, "needsRevision": case.revise}

            async def post(_, url, **kwargs):
                if url != HOST + "/api/chat":
                    raise ValueError("Only local Ollama is allowed")
                kwargs["json"]["options"].update(num_ctx=2048, num_gpu=0, num_predict=128, seed=42)
                start = time.perf_counter()
                response = (await client.request("POST", url, **kwargs)).raise_for_status()
                row["ms"] = round(1000 * (time.perf_counter() - start))
                data = response.json()
                row["raw"] = raw_flag(data["message"]["content"].strip())
                row["tokens"] = data.get("eval_count")
                return response

            with patch.object(httpx.AsyncClient, "post", post):
                verdict = await app.verifier_agent(case.note, assessment)
            if verdict["provider"] != "ollama":
                raise RuntimeError("Local model unavailable")
            row["combined"] = verdict["violation"]
            fallback = offline["verifier"]["outage"]
            row["rules"] = (case.name not in fallback["missed"] if case.revise
                            else case.name in fallback["falseAlerts"])
            rows.append(row)
            print(row, flush=True)
    errors = {
        key: {"missed": sum(r["needsRevision"] and not r[key] for r in rows),
              "falseAlerts": sum(not r["needsRevision"] and r[key] for r in rows)}
        for key in ("raw", "rules", "combined")
    }
    report = {"revision": REVISION, "model": MODEL, "digest": digest, "ollama": version,
              "medianMs": statistics.median(r["ms"] for r in rows), "errors": errors, "rows": rows}
    print(errors, report["medianMs"])
    OUTPUT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("checkout", type=Path)
    run_suite(parser.parse_args().checkout, run)
