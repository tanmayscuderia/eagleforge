# Quality Summary

- **Tested commit:** 34cb42099061c3ab9878bbec106c146b5c329b0a
- **Deployed commit:** 34cb42099061c3ab9878bbec106c146b5c329b0a
- **Generated:** 2026-12-20T21:43:19.370Z
- **Evidence source:** local (equivalent CI commands)
- **Overall (deterministic gates):** ✅ pass

## Qualifications

| Qualification | Status |
|---|---|
| Deterministic execution | verified |
| Model-enabled execution | partial |
| Deployment identity | verified |
| Evidence matches tested tree | yes |
| Submission readiness | **ready-with-limitations** |

- ℹ Gates were executed locally with the exact CI commands; hosted GitHub Actions is quota-blocked (no hosted run is claimed).

## Suites

| Suite | Passed | Failed | Skipped/Blocked |
|---|---|---|---|
| unit | 206 | 0 | 0 |
| integration | 0 | 0 | 0 |
| browser | 85 | 0 | 6 |
| smoke | 9 | 0 | 0 |
| modelEvaluations | 2 | 4 | 0 |

## Known limitations

- Legacy binary .doc/.ppt refused — CFB containers other than .msg/.xls are honestly refused — convert to modern formats. A gateway (Mortar) path could lift this later.
- OCR is English-only and capped at 10 pages — tesseract.js eng model; longer scans are truncated to the first 10 pages.
- EML base64 bodies are skipped — Header + first text/plain part extracted; base64 HTML bodies noted, not decoded.
- Multi-dataset JOINs not exposed in the planner — Datasets coexist as data_<hash> tables (isolation verified) but the deterministic planner composes one dataset at a time.
- Computer-use runtime not implemented — EagleForge has no computer-use capability yet — coverage matrix records it as not-implemented.
- Business recipes are guided launches, not 60 verified workflows — 60 declarative recipes (12 families) open a native studio with the objective set and the steps guided: 7 base, 51 conditional on inputs/tools, 2 preview-only. The gallery derives readiness from the real inputs + the registry and never overstates what runs.
- No browsable chat-history list — Each saved session carries its own chat; + New chat starts a fresh one in the same workspace. A list of past chats per workspace is not built — a past chat returns through its session restore.
- Voice uses the browser Speech API — Chrome/Edge only; intent parsing is deterministic keyword/number based, Hinglish phrasings supported.
- Export JSON carries inputs + verification, not full outputs — The verified scenario export is v1; full output export tracked on the roadmap.
- Model eval: 2–4 of 6 grounded harness layers pass per run — the product path (F) passes with glm-5p3-flash — Grounded harness (real validateComposition + PlanExecutor; ground truth 25.97% @12 / 20.55% @18) through the deployment key. Across 7 glm-5p3-flash and 6 glm-5p3 runs the dominant failure was nodes binding to undeclared plan inputs — fixed by stating the rule in the compose contract; after the fix (2 runs each) flash composed the product path (F) 2/2 — valid on the first attempt, exact ground truth, ~14–16 s — while glm-5p3 produced valid plans 2/2 but executed to ground truth 0/2 (~34 s). A (bare model) and B (contract only) yield no executable composition for either model; D (+DAG rules) is streaky. Lanes: flash for fast + orchestration, glm-5p3 for repair / verification / vision.
