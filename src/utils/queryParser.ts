/**
 * Simple SQL query parser utilities
 */

export function extractSelectColumns(sql: string): string[] {
  const match = sql.match(/SELECT\s+(.+?)\s+FROM/i);
  if (!match) return [];
  
  return match[1]
    .split(',')
    .map(col => col.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
}

export function extractFromTable(sql: string): string | null {
  const match = sql.match(/FROM\s+(\w+)/i);
  return match ? match[1] : null;
}

export function isSelectQuery(sql: string): boolean {
  return /^\s*SELECT/i.test(sql.trim());
}

export function formatQuery(sql: string): string {
  // Basic SQL formatting
  return sql
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s*SELECT\s+/gi, 'SELECT ')
    .replace(/\s*FROM\s+/gi, ' FROM ')
    .replace(/\s*WHERE\s+/gi, ' WHERE ')
    .replace(/\s*ORDER BY\s+/gi, ' ORDER BY ')
    .trim();
}

