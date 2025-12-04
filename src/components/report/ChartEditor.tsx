import { useState, useMemo, useEffect } from 'react';
import { useAppStore } from '../../store/appStore';
import { Panel } from '../layout/Panel';
import type { ChartType } from '../../types/report';
import './ChartEditor.css';

const CHART_TYPES: { value: ChartType; label: string }[] = [
  { value: 'bar', label: 'Bar Chart' },
  { value: 'line', label: 'Line Chart' },
  { value: 'pie', label: 'Pie Chart' },
  { value: 'area', label: 'Area Chart' },
  { value: 'scatter', label: 'Scatter Chart' },
];

export function ChartEditor() {
  const { selectedWidget, currentReport, updateWidget, queries, activeQuery } = useAppStore();
  const [localTitle, setLocalTitle] = useState(selectedWidget?.title || '');

  // Sync local title when selected widget changes
  useEffect(() => {
    setLocalTitle(selectedWidget?.title || '');
  }, [selectedWidget?.id, selectedWidget?.title]);

  // Find the query associated with the selected widget
  const widgetQuery = useMemo(() => {
    if (!selectedWidget) return null;
    return queries.find(q => q.id === selectedWidget.queryId) || activeQuery;
  }, [selectedWidget, queries, activeQuery]);

  // Get available columns from the query result
  const availableColumns = useMemo(() => {
    if (!widgetQuery?.result) return [];
    return widgetQuery.result.columns || [];
  }, [widgetQuery?.result]);

  if (!selectedWidget || selectedWidget.type !== 'chart') {
    return (
      <Panel title="Chart Options" className="chart-editor">
        <div className="chart-editor-empty">
          <p>Select a chart widget to configure its options.</p>
        </div>
      </Panel>
    );
  }

  const handleTitleChange = (newTitle: string) => {
    setLocalTitle(newTitle);
    if (currentReport) {
      updateWidget(selectedWidget.id, { title: newTitle });
    }
  };

  const handleChartTypeChange = (newChartType: ChartType) => {
    if (currentReport) {
      updateWidget(selectedWidget.id, { chartType: newChartType });
    }
  };

  const handleXAxisChange = (newXAxis: string) => {
    if (currentReport) {
      updateWidget(selectedWidget.id, {
        config: {
          ...selectedWidget.config,
          xAxis: newXAxis,
        },
      });
    }
  };

  const handleYAxisChange = (yAxisIndex: number, newYAxis: string) => {
    if (currentReport) {
      const currentYAxis = selectedWidget.config.yAxis || [];
      const newYAxisArray = [...currentYAxis];
      newYAxisArray[yAxisIndex] = newYAxis;
      updateWidget(selectedWidget.id, {
        config: {
          ...selectedWidget.config,
          yAxis: newYAxisArray,
        },
      });
    }
  };

  const handleAddYAxis = () => {
    if (currentReport && availableColumns.length > 0) {
      const currentYAxis = selectedWidget.config.yAxis || [];
      const nextColumn = availableColumns.find(
        col => col !== selectedWidget.config.xAxis && !currentYAxis.includes(col)
      ) || availableColumns[0];
      updateWidget(selectedWidget.id, {
        config: {
          ...selectedWidget.config,
          yAxis: [...currentYAxis, nextColumn],
        },
      });
    }
  };

  const handleRemoveYAxis = (index: number) => {
    if (currentReport) {
      const currentYAxis = selectedWidget.config.yAxis || [];
      updateWidget(selectedWidget.id, {
        config: {
          ...selectedWidget.config,
          yAxis: currentYAxis.filter((_, i) => i !== index),
        },
      });
    }
  };

  const currentYAxis = selectedWidget.config.yAxis || [];
  const currentXAxis = selectedWidget.config.xAxis || availableColumns[0] || '';

  return (
    <Panel title="Chart Options" className="chart-editor">
      <div className="chart-editor-content">
        {/* Title Section */}
        <div className="chart-editor-section">
          <label className="chart-editor-label">Title</label>
          <input
            type="text"
            className="chart-editor-input"
            value={localTitle}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Chart title"
          />
        </div>

        {/* Chart Type Section */}
        <div className="chart-editor-section">
          <label className="chart-editor-label">Chart Type</label>
          <select
            className="chart-editor-select"
            value={selectedWidget.chartType || 'bar'}
            onChange={(e) => handleChartTypeChange(e.target.value as ChartType)}
          >
            {CHART_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {/* X-Axis Section */}
        {selectedWidget.chartType !== 'pie' && (
          <div className="chart-editor-section">
            <label className="chart-editor-label">X-Axis</label>
            <select
              className="chart-editor-select"
              value={currentXAxis}
              onChange={(e) => handleXAxisChange(e.target.value)}
            >
              {availableColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Y-Axis Section */}
        {selectedWidget.chartType !== 'pie' && (
          <div className="chart-editor-section">
            <div className="chart-editor-label-row">
              <label className="chart-editor-label">Y-Axis</label>
              <button
                type="button"
                className="chart-editor-button-small"
                onClick={handleAddYAxis}
                disabled={currentYAxis.length >= availableColumns.length - 1}
              >
                + Add
              </button>
            </div>
            {currentYAxis.map((yAxis, index) => (
              <div key={index} className="chart-editor-yaxis-row">
                <select
                  className="chart-editor-select"
                  value={yAxis}
                  onChange={(e) => handleYAxisChange(index, e.target.value)}
                >
                  {availableColumns
                    .filter(col => col !== currentXAxis)
                    .map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  className="chart-editor-button-remove"
                  onClick={() => handleRemoveYAxis(index)}
                >
                  ×
                </button>
              </div>
            ))}
            {currentYAxis.length === 0 && (
              <div className="chart-editor-empty-state">
                <p>No Y-axis configured. Click "+ Add" to add a Y-axis.</p>
              </div>
            )}
          </div>
        )}

        {/* Pie Chart Configuration */}
        {selectedWidget.chartType === 'pie' && (
          <>
            <div className="chart-editor-section">
              <label className="chart-editor-label">Category (Label)</label>
              <select
                className="chart-editor-select"
                value={currentXAxis}
                onChange={(e) => handleXAxisChange(e.target.value)}
              >
                {availableColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>
            <div className="chart-editor-section">
              <label className="chart-editor-label">Value</label>
              <select
                className="chart-editor-select"
                value={currentYAxis[0] || ''}
                onChange={(e) => {
                  if (e.target.value) {
                    handleYAxisChange(0, e.target.value);
                  }
                }}
              >
                <option value="">Select a value column</option>
                {availableColumns
                  .filter(col => col !== currentXAxis)
                  .map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
              </select>
            </div>
          </>
        )}

        {/* Info Section */}
        <div className="chart-editor-section chart-editor-info">
          <div className="chart-editor-info-item">
            <span className="chart-editor-info-label">Query:</span>
            <span className="chart-editor-info-value">{widgetQuery?.sql || 'N/A'}</span>
          </div>
          <div className="chart-editor-info-item">
            <span className="chart-editor-info-label">Data Rows:</span>
            <span className="chart-editor-info-value">{widgetQuery?.result?.rowCount || 0}</span>
          </div>
        </div>
      </div>
    </Panel>
  );
}

