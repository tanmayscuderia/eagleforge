/**
 * The EagleKit catalog — 845 browser tools (OpenJellykit fork), generated
 * from src/tools meta. The reasoner SEES this universe and designs with it;
 * catalog-only tools are marked honestly: they cannot execute yet.
 */
export interface CatalogEntry {
  id: string;
  category: string;
  title: string;
  description: string;
  keywords: string[];
}

let cache: CatalogEntry[] | null = null;

export async function loadCatalog(): Promise<CatalogEntry[]> {
  if (cache) return cache;
  try {
    const r = await fetch('/eagleforge/catalog/jellykit.json');
    const j = (await r.json()) as { tools?: CatalogEntry[] };
    cache = j.tools ?? [];
  } catch {
    cache = [];
  }
  return cache;
}

/** Keyword-overlap retrieval — the objective decides which slice of the 845 the reasoner sees. */
export function retrieveCatalog(objective: string, entries: CatalogEntry[], k = 8): CatalogEntry[] {
  const words = objective.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  return entries
    .map((e) => {
      const hay = `${e.title} ${e.description} ${e.keywords.join(' ')} ${e.category}`.toLowerCase();
      return { e, score: words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.e);
}
