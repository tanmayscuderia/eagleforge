# Quality Summary

- **Tested commit:** 2dede45dbbe92c14ef898042a515ac982a938016
- **Deployed commit:** 2dede45dbbe92c14ef898042a515ac982a938016
- **Generated:** 2026-12-20T16:49:59.770Z
- **Evidence source:** local (equivalent CI commands)
- **Overall (deterministic gates):** ✅ pass

## Qualifications

| Qualification | Status |
|---|---|
| Deterministic execution | verified |
| Model-enabled execution | blocked |
| Deployment identity | verified |
| Evidence matches tested tree | yes |
| Submission readiness | **ready-with-limitations** |

- ℹ Model-enabled execution NOT verified: the eval harness was blocked (no provider access). Deterministic gates are independent of this.
- ℹ Gates were executed locally with the exact CI commands; hosted GitHub Actions is quota-blocked (no hosted run is claimed).

## Suites

| Suite | Passed | Failed | Skipped/Blocked |
|---|---|---|---|
| unit | 206 | 0 | 0 |
| integration | 0 | 0 | 0 |
| browser | 85 | 0 | 6 |
| smoke | 9 | 0 | 0 |
| modelEvaluations | 0 | 0 | 6 |

## Known limitations

- Legacy binary .doc/.ppt refused — CFB containers other than .msg/.xls are honestly refused — convert to modern formats. A gateway (Mortar) path could lift this later.
- OCR is English-only and capped at 10 pages — tesseract.js eng model; longer scans are truncated to the first 10 pages.
- EML base64 bodies are skipped — Header + first text/plain part extracted; base64 HTML bodies noted, not decoded.
- Multi-dataset JOINs not exposed in the planner — Datasets coexist as data_<hash> tables (isolation verified) but the deterministic planner composes one dataset at a time.
- Computer-use runtime not implemented — EagleForge has no computer-use capability yet — coverage matrix records it as not-implemented.
- Template gallery not built — Planned per ROADMAP; starter tiles on Home cover the interim.
- Business recipes are guided launches, not 60 verified workflows — 60 declarative recipes (12 families) open a native studio with the objective set and the steps guided: 7 base, 51 conditional on inputs/tools, 2 preview-only. The gallery derives readiness from the real inputs + the registry and never overstates what runs.
- No browsable chat-history list — Each saved session carries its own chat; + New chat starts a fresh one in the same workspace. A list of past chats per workspace is not built — a past chat returns through its session restore.
- Voice uses the browser Speech API — Chrome/Edge only; intent parsing is deterministic keyword/number based, Hinglish phrasings supported.
- Export JSON carries inputs + verification, not full outputs — The verified scenario export is v1; full output export tracked on the roadmap.
