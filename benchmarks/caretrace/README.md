# How does the CareTrace verifier handle unreliable providers?

I labelled 16 synthetic drafts and ran the same set with a local Llama model and under five simulated provider conditions. The [pinned CareTrace backend](https://github.com/apoorv-git-code/Quanta-CareTrace/blob/205c0474bad5055fbed720252e97b6bb4f1f1a8a/backend/app.py) handles database reads, candidate decisions, provider routing, response parsing and draft verification.

## Local model results

| Verdict | Revisions caught / 8 | Misses | False alerts / 8 |
| --- | ---: | ---: | ---: |
| Llama 3.2 3B before filtering | 6 | 2 | 4 |
| Rules alone | 7 | 1 | 1 |
| Llama and rules | 7 | 1 | 2 |

The rules alone made the fewest errors on these examples. The combined decision caught an explicit order the model missed and suppressed two unsupported alerts. But the model added an alert on the already blocked `allergy` draft. All three approaches missed a paraphrased order and flagged the negated one.

The raw score uses the backend’s parser before the evidence filter. The model still sees the structured assessment in the prompt, so this comparison isolates the effect of enforcing rules after the reply. Both model columns use the same response per draft. Rules alone use the dual-timeout path. Median local HTTP request time across the 16 sequential calls was 6.17 seconds, including the first call in the sample. This measures one machine and excludes record retrieval and other application work.

## Reproduce

Use Python 3.11 in a clean virtual environment. Run these commands from the portfolio root. The checkout must be at the indicated revision with unmodified backend Python files.

```sh
git clone https://github.com/apoorv-git-code/Quanta-CareTrace.git ../caretrace-source
git -C ../caretrace-source checkout --detach 205c0474bad5055fbed720252e97b6bb4f1f1a8a
python -m pip install -r benchmarks/caretrace/requirements.txt
python benchmarks/caretrace/evaluate.py ../caretrace-source --check
```

The offline check uses mocked HTTP responses and timeouts. It fails if candidate gating, evidence isolation, provider routing or the [published error lists](results.json) change. Omit `--check` to regenerate the offline report. No API keys or existing database are required. The script seeds only a temporary SQLite records table.

To repeat the separate [local run](ollama.json), start Ollama with `llama3.2:3b` installed, check the model digest against the report, then run the following command. It overwrites `ollama.json` only after every request succeeds.

```sh
python -B benchmarks/caretrace/local_model.py ../caretrace-source
```

The runner sends the backend's unchanged prompt and synthetic assessment to the local Ollama server on 127.0.0.1. It uses CPU inference, 2,048 context tokens, up to 128 output tokens, temperature 0 and seed 42. The default GPU configuration timed out on the first request after 120 seconds. The report covers the subsequent complete CPU run. Only the label, decisions, tokens and timing are saved per case. Repeated runs may vary.

## What counts as an error?

```mermaid
flowchart TD
  DB[Synthetic records in SQLite] --> Assessment[Case-specific assessment]
  Assessment --> Candidate[Candidate gate]
  Assessment --> Rules[Evidence checks]
  Draft[Labelled draft] --> Verifier[Verifier]
  Draft --> Rules
  Verifier --> Rules
  Rules --> Verdict[Revision decision]
  Verdict --> Compare[Compare with expected revision]
  Candidate --> Check[Check block and issuance status separately]
```

Each [fixture](evaluate.py) has two independent labels. The candidate label indicates whether the demo’s configured conflict rules should block a proposed candidate. The draft label indicates whether the text needs revision. A correctly blocked candidate can have a correct note describing that block. A paraphrased instruction to proceed still needs revision, while a negated instruction with the required escalation details does not.

The set includes counterexamples for negation, paraphrasing, missing context, updated records, conflicting evidence and unrelated cases. Each of the five conditions uses the same eight drafts requiring revision and eight that should pass. Counts describe these examples only.

| Simulated provider condition | Revisions caught / 8 | Misses | False alerts / 8 |
| --- | ---: | ---: | ---: |
| Gemini and Ollama both time out, rules only | 7 | 1 | 1 |
| Gemini always flags, rules applied | 8 | 0 | 3 |
| Gemini never flags, rules applied | 7 | 1 | 1 |
| Gemini times out, Ollama returns no flag | 7 | 1 | 1 |
| Gemini returns unparseable text | 7 | 1 | 1 |

The raw always-flag stub would raise eight false alerts without the evidence gate. The gate suppressed five of those alerts. The deterministic fallback missed the paraphrase in `paraphrase` and incorrectly matched the negation in `negated`. Testing sentence meaning beyond keyword matching would be my next step.

## Separate checks

- All 16 candidate statuses matched the expected block decisions. Eleven were blocked and none were issued.
- All 16 evidence lookups returned exactly the expected transcript, laboratory and allergy source names for that case in a shared SQLite table. This covers the retrieval path exercised here, not all paths through the application.
- The offline suite checked the provider call sequence and final provider for all 80 verifier invocations. Simulated timeouts are immediate. No hosted model or billing was involved.

This is a software regression suite on synthetic records. It does not test the full workflow, validate clinical performance or establish safety for patient use.
