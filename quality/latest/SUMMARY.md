# Quality Summary

- **Tested commit:** 54f6b3ccd61529476beba8f0ab3298e965b3605c
- **Deployed commit:** 68b69d94a29d663231e94d1118f39f03b5aa8728 ⚠️ MISMATCH
- **Generated:** 2026-12-17T16:29:36.509Z
- **Overall:** ✅ pass

| Suite | Passed | Failed | Skipped/Blocked |
|---|---|---|---|
| unit | 104 | 0 | 0 |
| integration | 0 | 0 | 0 |
| browser | 47 | 0 | 1 |
| smoke | 9 | 0 | 0 |
| modelEvaluations | 0 | 0 | 6 |

## Known limitations

- Legacy binary .doc/.ppt refused — CFB containers other than .msg/.xls are honestly refused — convert to modern formats. A gateway (Mortar) path could lift this later.
- OCR is English-only and capped at 10 pages — tesseract.js eng model; longer scans are truncated to the first 10 pages.
- EML base64 bodies are skipped — Header + first text/plain part extracted; base64 HTML bodies noted, not decoded.
- Multi-dataset JOINs not exposed in the planner — Datasets coexist as data_<hash> tables (isolation verified) but the deterministic planner composes one dataset at a time.
- Computer-use runtime not implemented — EagleForge has no computer-use capability yet — coverage matrix records it as not-implemented.
- Template gallery not built — Planned per ROADMAP; starter tiles on Home cover the interim.
- Voice uses the browser Speech API — Chrome/Edge only; intent parsing is deterministic keyword/number based, Hinglish phrasings supported.
- Export JSON carries inputs + verification, not full outputs — The verified scenario export is v1; full output export tracked on the roadmap.
