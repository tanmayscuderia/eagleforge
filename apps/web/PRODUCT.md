# EagleForge — Product Brief

The UI lives in `apps/web` — this is the product contract every surface change
is measured against. Read with [docs/UI-CONTRACT.md](../../docs/UI-CONTRACT.md).

## What it is

An adaptive, local-first multimodal workstation. You drop files — CSV, XLSX,
Parquet, PDF, DOCX, PPTX, EPUB, JSON, YAML, audio, video, images, ZIP (28
formats) — and a deterministic studio composes around them in ~150–260 ms,
computed entirely in this browser. If a model is connected, it reasons about
your data and recomposes the workspace live; if not, the honest deterministic
fallback still gives you a working app. Every number is kernel-committed and
badged; every export is gated by verification.

You can also start from the job instead of the file: **Business recipes**
(Home) offers 60 guided launches in 12 families — each a manifest over one of
the five studios — with a readiness chip computed from what is actually here
(`Runs now` · `Guided` · `Needs input` · `Preview only`), never from a
description.

## Who it's for

- **Data workers** who have a file and a question, not a notebook and an hour.
- **Evaluators** (buildathon judges, security reviewers) who test the honesty
  claims: badges, receipts, feasibility gating, key handling.
- **Operators** who know the job, not the file format — *"is this invoice
  policy-compliant?"* starts from a recipe; the product names the missing
  input instead of guessing.

## The promise — non-negotiable in any redesign

1. **Drop anything → a working app in seconds.** Computed locally first;
   the model is an upgrade, never a dependency.
2. **Every number is verifiable.** Kernel-committed snapshots only; trust
   badges and export gates reflect real business-rule checks.
3. **The model proposes; the kernel disposes.** Model output and file content
   are untrusted data; one mutation path; CAS-guarded commits.
4. **Honest failure.** Deterministic fallbacks are labeled; ui-only tools fail
   honestly (`E_KIT_EMBED` / `E_KIT_ABSENT`); nothing is faked.
5. **Local-first.** Works offline; keys never leave this browser; sessions
   persist locally.
6. **A recipe never pretends.** Readiness is derived from the live registry
   and the real inputs; sample data is an explicit, labeled choice
   (`sample data — synthetic`) and is never loaded over a real dataset.
7. **A conversation belongs to one chat + workspace.** Turns are
   owner-bound: a late reply cannot land in another chat; + New chat keeps
   the workspace's verified facts; another workspace recalls nothing.

## Jobs to be done

Pick a recipe (or ingest & profile a file) → get a studio (pricing /
analytics / document / media, launched over what is already here) → reason
with the copilot (memory, tasks, area-aware chat; a recipe's steps arrive as
intents) → recompute live with sliders (no model call) → verify and export
with receipts.

## Voice & tone

Calm, precise, engineer's confidence. State labels exactly as they are:
`✦ AI · off`, `VERIFIED`, `CONSTRAINT FAILED`, `recomposed ✓`, and the
readiness chips `Runs now` / `Guided` / `Needs input` / `Preview only`. No marketing
fluff inside the product; no exclamation marks in chrome.

## What it is NOT

Not a chat app with charts. Not a cloud SaaS. Not a notebook. Not a BI suite.
The canvas is a workspace of kernel-verified components — the copilot serves
it, never replaces it. Nor is it 60 separate apps: the business recipes are
guided launches over the same five studios.
