import { AgGridReact } from 'ag-grid-react';
import { useMemo } from 'react';
import { useAppStore } from '../../store/appStore';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import './QueryResults.css';

export function QueryResults() {
  const { activeQuery } = useAppStore();

  const rowData = useMemo(() => {
    if (!activeQuery?.result) return [];
    
    const { columns, rows } = activeQuery.result;
    return rows.map(row => {
      const obj: any = {};
      columns.forEach((col, idx) => {
        obj[col] = row[idx];
      });
      return obj;
    });
  }, [activeQuery?.result]);

  const columnDefs = useMemo(() => {
    if (!activeQuery?.result) return [];
    return activeQuery.result.columns.map(col => ({
      field: col,
      headerName: col,
      sortable: true,
      filter: true,
      resizable: true,
    }));
  }, [activeQuery?.result]);

  if (!activeQuery) {
    return (
      <div className="query-results-empty">
        <p>No query executed yet. Ask the agent to run a query or execute one manually.</p>
      </div>
    );
  }

  if (activeQuery.status === 'running') {
    return (
      <div className="query-results-loading">
        <div className="spinner"></div>
        <p>Executing query...</p>
      </div>
    );
  }

  if (activeQuery.status === 'error') {
    return (
      <div className="query-results-error">
        <h4>Query Error</h4>
        <p>{activeQuery.error || 'Unknown error occurred'}</p>
        <pre>{activeQuery.sql}</pre>
      </div>
    );
  }

  if (!activeQuery.result) {
    return (
      <div className="query-results-empty">
        <p>No results available</p>
      </div>
    );
  }

  return (
    <div className="query-results">
      <div className="query-results-header">
        <div className="query-results-meta">
          <span className="query-status success">Success</span>
          <span className="query-row-count">{activeQuery.result.rowCount} rows</span>
          {activeQuery.result.executionTime && (
            <span className="query-execution-time">
              {activeQuery.result.executionTime.toFixed(0)}ms
            </span>
          )}
        </div>
      </div>
      <div className="ag-theme-alpine" style={{ height: 'calc(100% - 60px)', width: '100%' }}>
        <AgGridReact
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={{
            flex: 1,
            minWidth: 100,
          }}
          pagination={true}
          paginationPageSize={50}
        />
      </div>
    </div>
  );
}

