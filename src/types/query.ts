export interface QueryResult {
  columns: string[];
  rows: any[][];
  rowCount: number;
  executionTime?: number;
}

export interface Query {
  id: string;
  sql: string;
  name?: string;
  executedAt?: string;
  result?: QueryResult;
  error?: string;
  status: 'idle' | 'running' | 'success' | 'error';
}

