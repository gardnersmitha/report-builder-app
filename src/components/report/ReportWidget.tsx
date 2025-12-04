import { useMemo } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { AgCharts } from 'ag-charts-react';
import type { ReportWidget as ReportWidgetType } from '../../types/report';
import { useAppStore } from '../../store/appStore';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import './ReportWidget.css';

interface ReportWidgetProps {
  widget: ReportWidgetType;
}

export function ReportWidget({ widget }: ReportWidgetProps) {
  const { queries, activeQuery, selectedWidget, setSelectedWidget } = useAppStore();
  
  const isSelected = selectedWidget?.id === widget.id;
  
  const handleClick = () => {
    setSelectedWidget(widget);
  };

  // Find the query associated with this widget
  const widgetQuery = useMemo(() => {
    // First, try to find the query in the queries array
    let foundQuery = queries.find(q => q.id === widget.queryId);
    
    // If not found, check if activeQuery matches
    if (!foundQuery && activeQuery?.id === widget.queryId) {
      foundQuery = activeQuery;
    }
    
    // Debug logging for troubleshooting (only in development)
    if (process.env.NODE_ENV === 'development') {
      if (!foundQuery) {
        console.warn(`[ReportWidget] Query not found for widget "${widget.title}" with queryId "${widget.queryId}"`);
        console.log('[ReportWidget] Available queries:', queries.map(q => ({ 
          id: q.id, 
          hasResult: !!q.result,
          status: q.status 
        })));
        console.log('[ReportWidget] Active query ID:', activeQuery?.id);
        console.log('[ReportWidget] Widget queryId:', widget.queryId);
      } else if (!foundQuery.result) {
        console.warn(`[ReportWidget] Query found but has no result for widget "${widget.title}"`);
        console.log('[ReportWidget] Query status:', foundQuery.status);
        console.log('[ReportWidget] Query ID:', foundQuery.id);
      } else {
        console.log(`[ReportWidget] ✓ Found query with result for widget "${widget.title}"`);
        console.log('[ReportWidget] Query result:', {
          rowCount: foundQuery.result.rowCount,
          columns: foundQuery.result.columns.length
        });
      }
    }
    
    return foundQuery || null;
  }, [queries, widget.queryId, activeQuery]);

  const chartData = useMemo(() => {
    // Only compute chart data for chart widgets
    if (widget.type !== 'chart' || !widgetQuery?.result) {
      return [];
    }
    
    const { columns, rows } = widgetQuery.result;
    
    if (!rows || rows.length === 0) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[ReportWidget] Query result has no rows for chart');
      }
      return [];
    }
    
    const data = rows.map((row, rowIdx) => {
      const obj: any = {};
      columns.forEach((col, idx) => {
        // Handle null/undefined values - AG Charts needs actual values
        const value = row[idx];
        obj[col] = value === null || value === undefined ? null : value;
      });
      return obj;
    }).filter(obj => {
      // Filter out completely empty rows (all null/undefined)
      return Object.values(obj).some(val => val !== null && val !== undefined);
    });
    
    if (process.env.NODE_ENV === 'development') {
      console.log('[ReportWidget] Chart data prepared:', {
        rowCount: data.length,
        columns: columns,
        sampleRow: data[0],
      });
    }
    
    return data;
  }, [widget.type, widgetQuery?.result]);

  const gridData = useMemo(() => {
    if (!widgetQuery?.result) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[ReportWidget] No query result available for grid data');
      }
      return [];
    }
    
    const { columns, rows } = widgetQuery.result;
    
    if (!rows || rows.length === 0) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[ReportWidget] Query result has no rows for grid');
      }
      return [];
    }
    
    if (!columns || columns.length === 0) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[ReportWidget] Query result has no columns for grid');
      }
      return [];
    }
    
    const data = rows.map((row, rowIdx) => {
      const obj: any = {};
      columns.forEach((col, idx) => {
        // Preserve all values including null/undefined for grid display
        obj[col] = row[idx];
      });
      return obj;
    });
    
    if (process.env.NODE_ENV === 'development') {
      console.log('[ReportWidget] Grid data prepared:', {
        rowCount: data.length,
        columns: columns,
        sampleRow: data[0],
        columnDefsCount: columns.length,
      });
    }
    
    return data;
  }, [widgetQuery?.result]);

  const columnDefs = useMemo(() => {
    if (!widgetQuery?.result || !widgetQuery.result.columns) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[ReportWidget] No columns available for columnDefs');
      }
      return [];
    }
    
    const defs = widgetQuery.result.columns.map(col => ({
      field: col,
      headerName: col,
      sortable: true,
      filter: true,
      resizable: true,
    }));
    
    if (process.env.NODE_ENV === 'development') {
      console.log('[ReportWidget] Column definitions created:', {
        count: defs.length,
        fields: defs.map(d => d.field),
      });
    }
    
    return defs;
  }, [widgetQuery?.result]);

  const chartOptions = useMemo(() => {
    // Only compute chart options for chart widgets
    if (widget.type !== 'chart' || !widgetQuery?.result || !widget.chartType) {
      return null;
    }

    const { columns } = widgetQuery.result;
    const xAxis = widget.config.xAxis || columns[0];
    const yAxis = widget.config.yAxis || [columns[1]];

    // Validate that the axis columns exist in the data
    if (!columns.includes(xAxis)) {
      console.warn(`X-axis column "${xAxis}" not found in data. Available columns:`, columns);
      return null;
    }
    
    const invalidYAxis = yAxis.filter((y: string) => !columns.includes(y));
    if (invalidYAxis.length > 0) {
      console.warn(`Y-axis columns not found in data:`, invalidYAxis, 'Available columns:', columns);
    }
    const validYAxis = yAxis.filter((y: string) => columns.includes(y));
    if (validYAxis.length === 0) {
      console.warn('No valid Y-axis columns found');
      return null;
    }

    // Pie chart configuration
    if (widget.chartType === 'pie') {
      return {
        data: chartData,
        series: [{
          type: 'pie',
          angleKey: validYAxis[0],
          labelKey: xAxis,
        }],
        legend: {
          enabled: true,
        },
      };
    }

    // Cartesian charts (bar, line, area, scatter) need axes configuration
    const baseOptions: any = {
      data: chartData,
      series: validYAxis.map((y: string) => ({
        type: widget.chartType,
        xKey: xAxis,
        yKey: y,
      })),
      axes: [
        {
          type: 'category',
          position: 'bottom',
          title: {
            text: xAxis,
          },
        },
        {
          type: 'number',
          position: 'left',
          title: {
            text: validYAxis.length === 1 ? validYAxis[0] : 'Values',
          },
        },
      ],
      legend: {
        enabled: validYAxis.length > 1,
      },
    };

    return baseOptions;
  }, [chartData, widget, widgetQuery?.result]);

  if (!widgetQuery) {
    return (
      <div className="report-widget-empty">
        <p>Query not found. The query for this widget may have been cleared.</p>
        <small>Query ID: {widget.queryId}</small>
      </div>
    );
  }

  if (!widgetQuery.result) {
    return (
      <div className="report-widget-empty">
        <p>No data available.</p>
        {widgetQuery.status === 'running' && (
          <p>Query is still executing...</p>
        )}
        {widgetQuery.status === 'error' && (
          <p>Query failed: {widgetQuery.error}</p>
        )}
        {widgetQuery.status === 'idle' && (
          <p>Query has not been executed yet.</p>
        )}
      </div>
    );
  }

  if (!widgetQuery.result.rows || widgetQuery.result.rows.length === 0) {
    return (
      <div className="report-widget-empty">
        <p>Query returned no data.</p>
      </div>
    );
  }

  // Debug logging
  if (process.env.NODE_ENV === 'development') {
    const debugInfo: any = {
      id: widget.id,
      type: widget.type,
      title: widget.title,
      queryId: widget.queryId,
      gridDataLength: gridData.length,
      columnDefsCount: columnDefs.length,
    };
    
    // Only include chart-related debug info for chart widgets
    if (widget.type === 'chart') {
      debugInfo.chartType = widget.chartType;
      debugInfo.hasChartOptions = !!chartOptions;
      debugInfo.chartDataLength = chartData.length;
    }
    
    console.log('[ReportWidget] Rendering widget:', debugInfo);
  }

  return (
    <div 
      className={`report-widget ${isSelected ? 'report-widget-selected' : ''}`}
      onClick={handleClick}
      style={{ cursor: 'pointer' }}
    >
      <div className="report-widget-header">
        <h3>{widget.title}</h3>
      </div>
      <div className="report-widget-content">
        {widget.type === 'grid' ? (
          gridData.length > 0 && columnDefs.length > 0 ? (
            <div className="ag-theme-alpine" style={{ height: '400px', width: '100%' }}>
              <AgGridReact
                rowData={gridData}
                columnDefs={columnDefs}
                defaultColDef={{
                  flex: 1,
                  minWidth: 100,
                }}
                pagination={true}
                paginationPageSize={50}
              />
            </div>
          ) : (
            <div className="report-widget-empty">
              <p>No data to display in grid</p>
              {process.env.NODE_ENV === 'development' && (
                <small>
                  Grid data rows: {gridData.length}, 
                  Column defs: {columnDefs.length},
                  Query has result: {widgetQuery?.result ? 'Yes' : 'No'},
                  Query rows: {widgetQuery?.result?.rows?.length || 0}
                </small>
              )}
            </div>
          )
        ) : widget.type === 'chart' ? (
          widget.chartType && chartOptions ? (
            <div style={{ height: '400px', width: '100%' }}>
              <AgCharts options={chartOptions} />
            </div>
          ) : (
            <div className="report-widget-empty">
              <p>Chart configuration error. Check console for details.</p>
              {process.env.NODE_ENV === 'development' && (
                <small>
                  Chart type: {widget.chartType || 'not set'}, 
                  Has data: {chartData.length > 0 ? 'Yes' : 'No'},
                  Has options: {chartOptions ? 'Yes' : 'No'},
                  Widget type: {widget.type}
                </small>
              )}
            </div>
          )
        ) : (
          <div className="report-widget-empty">
            <p>Invalid widget configuration</p>
            {process.env.NODE_ENV === 'development' && (
              <small>
                Widget type: {widget.type || 'not set'}, 
                Chart type: {widget.chartType || 'none (expected for grid)'}
              </small>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

