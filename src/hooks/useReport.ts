import { useCallback } from 'react';
import type { Report, ReportWidget } from '../types/report';
import { useAppStore } from '../store/appStore';

export function useReport() {
  const {
    currentReport,
    setCurrentReport,
    updateReport,
    addWidget,
    removeWidget,
    updateWidget,
    saveReport,
    loadReports,
  } = useAppStore();

  const createReport = useCallback((name: string = 'New Report'): Report => {
    const report: Report = {
      id: `report-${Date.now()}`,
      name,
      widgets: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setCurrentReport(report);
    return report;
  }, [setCurrentReport]);

  const addWidgetToReport = useCallback((widget: Omit<ReportWidget, 'id'>): ReportWidget => {
    const newWidget: ReportWidget = {
      ...widget,
      id: `widget-${Date.now()}`,
    };
    addWidget(newWidget);
    return newWidget;
  }, [addWidget]);

  return {
    currentReport,
    createReport,
    updateReport,
    addWidget: addWidgetToReport,
    removeWidget,
    updateWidget,
    saveReport,
    loadReports,
  };
}

