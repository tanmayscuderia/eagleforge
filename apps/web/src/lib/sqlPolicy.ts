/** Pure SQL policy (no DuckDB import — usable from Node/MCP and tests). */
const NAME_RE = /^[a-z_][a-z0-9_]{0,63}$/;
const FORBIDDEN = /\b(insert|update|delete|alter|attach|detach|pragma|copy|export|import|install|load|call)\b/i;
const EXTERNAL = /(https?:\/\/|s3:\/\/|gs:\/\/|azure:\/\/)/i; // external access stays disabled

export function assertSafeSqlPolicy(sql: string, createdTables: Set<string>): void {
  const trimmed = sql.trim().replace(/;+$/, '');
  if (EXTERNAL.test(trimmed)) {
    throw Object.assign(new Error('external locations are disabled — local tables only'), { code: 'E_SQL_EXTERNAL', recoverable: false });
  }
  const create = trimmed.match(/^create\s+(?:or\s+replace\s+)?table\s+([a-z_][a-z0-9_]*)\s+as\s+([\s\S]+)$/i);
  if (create) {
    if (!NAME_RE.test(create[1])) {
      throw Object.assign(new Error(`table name '${create[1]}' must match ${NAME_RE}`), { code: 'E_SQL_NAME', recoverable: false });
    }
    const body = create[2].trim();
    if (!/^(select|with)\b/i.test(body) || FORBIDDEN.test(body)) {
      throw Object.assign(new Error('CREATE TABLE must be AS SELECT over local tables'), { code: 'E_SQL_WRITE', recoverable: false });
    }
    return;
  }
  const drop = trimmed.match(/^drop\s+table\s+(?:if\s+exists\s+)?([a-z_][a-z0-9_]*)$/i);
  if (drop) {
    const name = drop[1].toLowerCase();
    if (!createdTables.has(name) && !name.startsWith('data_')) {
      throw Object.assign(new Error('only workspace-created tables can be dropped'), { code: 'E_SQL_WRITE', recoverable: false });
    }
    return;
  }
  if (!/^(select|with)\b/i.test(trimmed) || FORBIDDEN.test(trimmed)) {
    throw Object.assign(new Error('only SELECT/WITH queries (or CREATE TABLE … AS SELECT) are permitted'), { code: 'E_SQL_READONLY', recoverable: false });
  }
}
