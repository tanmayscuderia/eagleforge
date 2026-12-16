# Workspace Renderer — eagle.workspace.v1

The model generates a **structured UI specification**, not uncontrolled
JavaScript. The renderer maps declarations to a reusable component registry
bound to real DAG results.

## Spec

```json
{
  "schema": "eagle.workspace.v1",
  "revision": 1,
  "title": "Enterprise Pricing Studio",
  "layout": { "type": "grid", "columns": 12 },
  "components": [
    { "id": "discount", "type": "slider", "span": 4,
      "props": { "label": "Customer discount", "min": 0, "max": 30, "suffix": "%" },
      "bindings": { "value": { "source": "input", "ref": "discount" } },
      "actions": { "change": "workspace.update_input" } },
    { "id": "netRev", "type": "metric", "span": 4,
      "props": { "label": "Projected revenue", "format": "currency-inr" },
      "bindings": { "value": { "source": "node", "ref": "node.listRevenueAfterDiscount.output.value" } } }
  ]
}
```

## Component library (v1: 6 live, target 12–18)

| Group | Components |
|---|---|
| Data | `metric` ✅, `table` ✅, pivot grids ○ |
| Charts | `barchart` ✅, line/scatter/heatmap ○ |
| Inputs | `slider` ✅, select/forms ○ |
| Verification | `rulecheck` ✅, test results ○ |
| Execution | `dagview` ○, timelines ○ |
| Actions | `export` ✅, approve/regenerate ○ |
| Documents/Media/Live | PDF preview, galleries, transcripts ○ |

## Binding + behavior rules

- Components bind to **node outputs** (`node.<id>.output.<path>`) or **user
  inputs** (`inputs.<name>`) — nothing renders from thin air.
- Ordinary interactions (slider drags, filters) **execute locally** — no model
  call; only affected DAG nodes re-run.
- `revision` checks reject stale patches.
- Every workspace shows VERIFIED / PROVISIONAL from actual validator outcomes.
- Generated code is **never** executed in the app; components are registry
  implementations of declared shapes.
