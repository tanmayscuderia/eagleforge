/**
 * Workspace scoping for the shared DuckDB catalog (audit P1 — "SQL scope").
 *
 * The WASM catalog is shared by every studio in the tab. Without scoping, the
 * agent's `list_tables` / `query_data` in one workspace could discover and read
 * another workspace's tables. Every table now carries its owning workspace(s):
 *   • a table is VISIBLE to a workspace when it is owned by it (or unscoped);
 *   • SQL that names a foreign table is rejected with E_SQL_SCOPE before it
 *     reaches the engine — list_tables hiding it is necessary, not sufficient;
 *   • forgetting a workspace releases its tables (names no workspace owns any
 *     more are returned so the caller can drop them).
 * Pure (no DuckDB import) so the policy is unit-testable in Node.
 */
export class TableScope {
  /** lowercase table name → owning workspace ids */
  private owners = new Map<string, Set<string>>();

  /** Register that `workspaceId` owns (or shares) `name`. */
  join(name: string, workspaceId: string): void {
    const key = name.toLowerCase();
    const set = this.owners.get(key) ?? new Set<string>();
    set.add(workspaceId);
    this.owners.set(key, set);
  }

  /** A table is visible when unscoped (pre-scoping legacy) or owned by the workspace. */
  owns(name: string, workspaceId: string): boolean {
    const set = this.owners.get(name.toLowerCase());
    return !set || set.has(workspaceId);
  }

  all(): string[] {
    return [...this.owners.keys()];
  }

  /**
   * Reject SQL that names a table outside `workspaceId`. Identifiers are
   * matched as whole words (quoted or bare). A foreign table name appearing
   * inside a string literal is a harmless false positive — the agent simply
   * rewrites the query; a miss would be a cross-workspace leak.
   */
  assertSqlScoped(sql: string, workspaceId: string): void {
    for (const name of this.owners.keys()) {
      if (this.owns(name, workspaceId)) continue;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(^|[^a-z0-9_])${escaped}([^a-z0-9_]|$)`, 'i').test(sql)) {
        throw Object.assign(
          new Error(`table '${name}' belongs to another workspace — SQL is scoped to the current workspace's tables`),
          { code: 'E_SQL_SCOPE', recoverable: false },
        );
      }
    }
  }

  /** Release a workspace — returns the table names no workspace owns any more. */
  forget(workspaceId: string): string[] {
    const orphaned: string[] = [];
    for (const [name, set] of this.owners) {
      set.delete(workspaceId);
      if (!set.size) {
        orphaned.push(name);
        this.owners.delete(name);
      }
    }
    return orphaned;
  }
}
