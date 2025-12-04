import { useAppStore } from '../../store/appStore';
import { Panel } from '../layout/Panel';
import { QueryResults } from './QueryResults';
import './DataPreview.css';

export function DataPreview() {
  const { activeQuery, useMockData } = useAppStore();

  // Only show if there's a query with results
  if (!activeQuery || !activeQuery.result) {
    return null;
  }

  const title = `Data Preview${useMockData ? ' (Mock Data)' : ''}`;

  return (
    <Panel title={title} className="data-preview">
      <div className="data-preview-content">
        <div className="data-preview-query-info">
          <div className="query-sql">
            <strong>Query:</strong>
            <pre>{activeQuery.sql}</pre>
          </div>
        </div>
        <QueryResults />
      </div>
    </Panel>
  );
}

