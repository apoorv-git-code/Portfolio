"""Rebuild the JTH sample independently. Print aggregate diagnostics only."""

import argparse
import csv
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path


# SHA-256 fingerprints of the local research snapshot, not publisher signatures.
SHA256 = {
    "jobs.csv": "5bcd9e4379e558b98418e2242d321757612a96887b934e0d3ece6eb4a9952628",
    "history.csv": "0348bb0017156a91fe40fdd4346846982587940a0796dae3941da55312ade2a3",
    "candidates.csv": "4328ceb1678757ce19b62105e97cca70759f38c332bef13cf9746badbbf3f692",
}
SKILLS = ("skills", "llm_hard_skills", "llm_programming_languages", "llm_tools_technologies")


def verify(directory):
    for name, expected in SHA256.items():
        if hashlib.sha256((directory / name).read_bytes()).hexdigest() != expected:
            raise ValueError(f"{name} differs from the benchmark snapshot")


def records(directory, name):
    with (directory / name).open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            if None in row or None in row.values():
                raise ValueError(f"Malformed row in {name}")
            yield row


def profiles(directory, name, key):
    index = {}
    for row in records(directory, name):
        if not row[key].strip() or row[key] in index:
            raise ValueError(f"Missing or duplicate {key}")
        index[row[key]] = row
    return index


def has_skills(row):
    return any(token.strip().lower() not in ("", "_rare_skill_")
               for field in SKILLS for token in row[field].split(";"))


def audit(directory):
    verify(directory)
    jobs = profiles(directory, "jobs.csv", "job_id")
    people = profiles(directory, "candidates.csv", "candidate_id")
    applications = set()
    pools = defaultdict(lambda: defaultdict(list))
    for row in records(directory, "history.csv"):
        jid, cid = row["job_id"], row["candidate_id"]
        if jid not in jobs or cid not in people:
            raise ValueError("Unmatched profile in history")
        if not row["application_id"] or row["application_id"] in applications:
            raise ValueError("Missing or duplicate application ID")
        applications.add(row["application_id"])
        # Use column patterns as an independent check of the six event fields.
        events = [v.strip() for k, v in row.items()
                  if k.endswith("_interview_date") or k.startswith("job_offer_")]
        if len(events) != 6:
            raise ValueError("Unexpected history schema")
        pools[jid][cid].append((any(events), bool(row["1st_interview_date"].strip()),
                                bool(row["job_offer_accepted_date"].strip())))

    source = Counter(jobs=len(jobs), candidates=len(people), trajectories=len(applications),
                     observed_jobs=len(pools), pairs=sum(map(len, pools.values())))
    selected = Counter()
    contracts = defaultdict(Counter)
    appearances = Counter()
    for jid, pool in pools.items():
        positives = {cid for cid, rows in pool.items() if any(r[0] for r in rows)}
        source["positives"] += len(positives)
        source["repeated_pairs"] += sum(len(rows) > 1 for rows in pool.values())
        if len(pool) < 10:
            source["jobs_below_ten"] += 1
            continue
        if not positives:
            source["remaining_jobs_without_positives"] += 1
            continue
        job = jobs[jid]
        selected["jobs"] += 1
        selected["jobs_missing_experience"] += not job["years_experience"]
        selected["jobs_without_skills"] += not has_skills(job)
        selected["pairs"] += len(pool)
        selected["positives"] += len(positives)
        matches = 0
        for cid, rows in pool.items():
            person = people[cid]
            appearances[cid] += 1
            selected["repeated_pairs"] += len(rows) > 1
            selected["mixed_label_pairs"] += len({r[0] for r in rows}) > 1
            selected["positives_without_first_interview"] += (
                cid in positives and not any(r[1] for r in rows))
            selected["pairs_with_accepted_offer"] += any(r[2] for r in rows)
            selected["pairs_missing_experience"] += not person["years_experience"]
            selected["pairs_without_skills"] += not has_skills(person)
            selected["pairs_missing_profile_date"] += not person["create_date"]
            selected["pairs_profile_created_after_job"] += person["create_date"] > job["create_date"]
            if not job["contract_type"] or ";" in job["contract_type"]:
                raise ValueError("Expected one contract per vacancy")
            if not person["contract_type"]:
                status = "unknown"
            elif job["contract_type"] in person["contract_type"].split(";"):
                status = "match"
                matches += 1
            else:
                status = "mismatch"
            contracts[status]["pairs"] += 1
            contracts[status]["positives"] += cid in positives
        selected["strict_underfilled_jobs"] += matches < 5
        selected["strict_empty_slots"] += max(0, 5 - matches)
    selected["unique_candidates"] = len(appearances)
    selected["candidates_in_multiple_jobs"] = sum(n > 1 for n in appearances.values())
    return {"source": source, "selected": selected, "selected_contracts": contracts}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    print(json.dumps(audit(parser.parse_args().directory), indent=2, sort_keys=True))
