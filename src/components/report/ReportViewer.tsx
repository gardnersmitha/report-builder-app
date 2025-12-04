import { useEffect } from 'react';
import { useAppStore } from '../../store/appStore';
import { ReportWidget } from './ReportWidget';
import { Panel } from '../layout/Panel';
import './ReportViewer.css';

export function ReportViewer() {
  const { currentReport, loadReports } = useAppStore();

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (!currentReport) {
    return (
      <Panel title="Report" className="report-viewer">
        <div className="report-viewer-empty">
          <p>No report selected. Create a new report or ask the agent to add widgets.</p>
        </div>
      </Panel>
    );
  }

  return (
    <Panel title={currentReport.name || 'Report'} className="report-viewer">
      <div className="report-viewer-content">
        {currentReport.widgets.length === 0 ? (
          <div className="report-viewer-empty">
            <p>This report has no widgets yet. Ask the agent to add charts or tables.</p>
          </div>
        ) : (
          currentReport.widgets.map((widget) => (
            <ReportWidget key={widget.id} widget={widget} />
          ))
        )}
      </div>
    </Panel>
  );
}

