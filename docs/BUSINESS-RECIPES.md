# Business recipes — 60 declarative launches over the five studios

Source of truth: `apps/web/src/templates/businessRecipes.data.ts` (generated
from the Final Pack's `business-recipes.json`, schema
`eagleforge.business-recipes.v2` — minified, committed). Types, the enforced
vocabulary check, ranking and readiness live in `businessRecipes.ts`.

## What a recipe is — and is not

A recipe is a **manifest over an existing builder**. It names an intent
(trigger phrases), chooses one of the five native studios
(`baseTemplateId`), lists semantic output slots (panels — `primary`, `rows`,
`findings`, `evidence`… — **not** node refs), the guided steps, the follow-up
intents and what verification means. It carries **no execution logic**: the
kernel runs the base builder; Stage B and the copilot receive the recipe as a
bounded hint; a follow-up is an intent the agent resolves to real tools.

It is **not** "60 verified workflows". Seven recipes declare `base`
(the base studio exists in source), 51 `conditional` (the specialized path
needs live inputs/tools), 2 `preview`. The product never says otherwise.

| Base studio | Recipes | Needs |
|---|---|---|
| Data Intelligence | 20 | a table (CSV / Excel / JSON…) |
| Document Intelligence | 17 | a document (PDF / DOCX / PPTX…) |
| Combined Workstation | 12 | mixed sources |
| Media Lab | 8 | audio / video / image |
| Decision Studio | 3 | a table with the calculator's columns |

12 families × 5: Executive · Finance · Sales · Customer operations · Data ·
Documents · Media · Engineering · Research · Projects · E-commerce · General.
16 capability ids, all registered (RECIPE-UNIT-02 fails on a rename).

## Readiness is derived

`readinessFor(recipe, ctx)` reads the live registry (`tierOf`) and the
workspace's real inputs — never the descriptor's own claim:

| Level | Meaning |
|---|---|
| `Runs now` | base studio + required inputs present, every capability `local` |
| `Guided` | the studio opens with this objective; specialized steps are guided (missing columns are named) |
| `Needs input` | the required input is not present — nothing is loaded over your data |
| `Preview only` | a declared capability is absent / interactive-only on this build |

The chip names what is missing where it can: `Needs a table` · `Needs a
document` · `Needs audio/video` · `Needs an image`, or two of them (`Needs a
table or a document`); recipes spanning three or more kind families — or
none — say `Needs input`. A table that is present but short of the
calculator's columns reads `Guided — columns missing` and names them.

## Launching

- **Use what is here** — builds over what is already in memory; the same
  workspace, the same artifact, nothing replaced.
- **Try with sample data** — the synthetic sales fixture; offered only when no
  real table is loaded, labeled `sample data — synthetic` on the workspace.
- **Browse files…** — the drop's new workspace keeps the recipe
  (`queuedRecipeRef`), whatever format arrives.

The canvas banner shows the recipe, its guided steps, verification and the
follow-up intents; `world.intent` carries the objective + steps so the
copilot brief and Stage B hint are recipe-aware. A native build (plain drop,
template launcher) leaves the recipe context.

## Tests

- `RECIPE-UNIT-01…05` — 60 survive the vocabulary check (12 × 5, real bases,
  component types, kinds), every capability id resolves, ranking, derived
  readiness, fuzzy column matching (`templates/businessRecipes.test.ts`)
- `RECIPE-E2E-001` — gallery, derived readiness, explicit launch, a real
  dataset is never overwritten
- `RECIPE-E2E-002` — follow-ups reach the copilot with the recipe in the brief

## Regenerating the data module

```bash
node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('<recipes>.json','utf8'));fs.writeFileSync('apps/web/src/templates/businessRecipes.data.ts',HEADER+JSON.stringify(j.recipes)+';\n')"
```

Keep the header comment; the data is the contract and `RECIPE-UNIT-01` pins
the shape.
