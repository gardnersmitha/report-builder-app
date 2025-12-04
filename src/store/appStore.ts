import { create } from 'zustand';
import type { Report, ReportWidget } from '../types/report';
import type { Query } from '../types/query';
import type { ChatMessage } from '../types/chat';
import type { BigQueryConfig } from '../types/bigquery';

type View = 'reports' | 'settings';

interface AppState {
  // Navigation state
  currentView: View;
  
  // Report state
  currentReport: Report | null;
  reports: Report[];
  selectedWidget: ReportWidget | null;
  
  // Query state
  activeQuery: Query | null;
  queries: Query[];
  
  // Chat state
  messages: ChatMessage[];
  
  // BigQuery connection
  useMockData: boolean;
  bigQueryConnected: boolean;
  bigQueryConfig: BigQueryConfig | null;
  
  // Actions
  setCurrentView: (view: View) => void;
  setCurrentReport: (report: Report | null) => void;
  updateReport: (report: Report) => void;
  addWidget: (widget: ReportWidget) => void;
  removeWidget: (widgetId: string) => void;
  updateWidget: (widgetId: string, updates: Partial<ReportWidget>) => void;
  setSelectedWidget: (widget: ReportWidget | null) => void;
  
  setActiveQuery: (query: Query | null) => void;
  addQuery: (query: Query) => void;
  updateQuery: (queryId: string, updates: Partial<Query>) => void;
  
  addMessage: (message: ChatMessage) => void;
  clearMessages: () => void;
  
  setUseMockData: (useMock: boolean) => void;
  setBigQueryConnected: (connected: boolean) => void;
  setBigQueryConfig: (config: BigQueryConfig | null) => void;
  
  // Persistence
  saveReport: () => void;
  loadReports: () => void;
  loadBigQueryConfig: () => void;
  saveBigQueryConfig: () => void;
  saveQueries: () => void;
  loadQueries: () => void;
}

const createDefaultReport = (): Report => ({
  id: `report-${Date.now()}`,
  name: 'New Report',
  widgets: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export const useAppStore = create<AppState>((set, get) => ({
  currentView: 'reports',
  currentReport: null,
  reports: [],
  selectedWidget: null,
  activeQuery: null,
  queries: [],
  messages: [],
  useMockData: true,
  bigQueryConnected: false,
  bigQueryConfig: null,
  
  setCurrentView: (view) => set({ currentView: view }),
  
  setSelectedWidget: (widget) => set({ selectedWidget: widget }),
  
  setCurrentReport: (report) => {
    set((state) => {
      const newState = { ...state, currentReport: report };
      // Add report to reports list if it's new
      if (report && !state.reports.find(r => r.id === report.id)) {
        newState.reports = [...state.reports, report];
      }
      return newState;
    });
    // Auto-save when switching reports
    if (report) {
      get().saveReport();
    }
  },
  
  updateReport: (report) => {
    const updated = { ...report, updatedAt: new Date().toISOString() };
    set((state) => ({
      currentReport: state.currentReport?.id === report.id ? updated : state.currentReport,
      reports: state.reports.map((r) => (r.id === report.id ? updated : r)),
    }));
  },
  
  addWidget: (widget) => {
    const state = get();
    if (!state.currentReport) {
      const newReport = createDefaultReport();
      set({ currentReport: newReport });
    }
    const report = get().currentReport!;
    const updated = {
      ...report,
      widgets: [...report.widgets, widget],
      updatedAt: new Date().toISOString(),
    };
    get().updateReport(updated);
  },
  
  removeWidget: (widgetId) => {
    const state = get();
    if (!state.currentReport) return;
    const report = state.currentReport;
    const updated = {
      ...report,
      widgets: report.widgets.filter((w) => w.id !== widgetId),
      updatedAt: new Date().toISOString(),
    };
    get().updateReport(updated);
  },
  
  updateWidget: (widgetId, updates) => {
    const state = get();
    if (!state.currentReport) return;
    const report = state.currentReport;
    const updated = {
      ...report,
      widgets: report.widgets.map((w) =>
        w.id === widgetId ? { ...w, ...updates } : w
      ),
      updatedAt: new Date().toISOString(),
    };
    get().updateReport(updated);
  },
  
  setActiveQuery: (query) => set({ activeQuery: query }),
  
  addQuery: (query) => {
    set((state) => {
      // Don't add duplicate queries
      if (state.queries.find(q => q.id === query.id)) {
        return state;
      }
      const updatedQueries = [...state.queries, query];
      return { queries: updatedQueries };
    });
    // Persist queries after adding
    get().saveQueries();
  },
  
  updateQuery: (queryId, updates) => {
    set((state) => {
      const updatedQueries = state.queries.map((q) =>
        q.id === queryId ? { ...q, ...updates } : q
      );
      const updatedActiveQuery =
        state.activeQuery?.id === queryId
          ? { ...state.activeQuery, ...updates }
          : state.activeQuery;
      
      // Persist queries after update
      get().saveQueries();
      
      return {
        queries: updatedQueries,
        activeQuery: updatedActiveQuery,
      };
    });
  },
  
  addMessage: (message) => {
    set((state) => ({
      messages: [...state.messages, message],
    }));
  },
  
  clearMessages: () => set({ messages: [] }),
  
  setUseMockData: (useMock) => set({ useMockData: useMock }),
  
  setBigQueryConnected: (connected) => set({ bigQueryConnected: connected }),
  
  setBigQueryConfig: (config) => {
    set({ bigQueryConfig: config });
    get().saveBigQueryConfig();
  },
  
  loadBigQueryConfig: () => {
    try {
      const stored = localStorage.getItem('bigquery-config');
      if (stored) {
        const config = JSON.parse(stored);
        set({ bigQueryConfig: config });
      }
    } catch (error) {
      console.error('Failed to load BigQuery config:', error);
    }
  },
  
  saveBigQueryConfig: () => {
    try {
      const config = get().bigQueryConfig;
      if (config) {
        localStorage.setItem('bigquery-config', JSON.stringify(config));
      } else {
        localStorage.removeItem('bigquery-config');
      }
    } catch (error) {
      console.error('Failed to save BigQuery config:', error);
    }
  },
  
  saveReport: () => {
    const state = get();
    if (state.currentReport) {
      try {
        let reports = [...state.reports];
        const index = reports.findIndex((r) => r.id === state.currentReport!.id);
        if (index >= 0) {
          reports[index] = state.currentReport;
        } else {
          reports.push(state.currentReport);
        }
        localStorage.setItem('reports', JSON.stringify(reports));
        set({ reports });
      } catch (error) {
        console.error('Failed to save report:', error);
      }
    }
  },
  
  loadReports: () => {
    try {
      const stored = localStorage.getItem('reports');
      if (stored) {
        const reports = JSON.parse(stored);
        set({ reports });
        // Set the first report as current if none is selected
        const state = get();
        if (!state.currentReport && reports.length > 0) {
          set({ currentReport: reports[0] });
        }
      }
    } catch (error) {
      console.error('Failed to load reports:', error);
    }
  },
  
  saveQueries: () => {
    try {
      const state = get();
      // Only save queries that have results (completed queries)
      const queriesWithResults = state.queries.filter(q => q.result);
      localStorage.setItem('queries', JSON.stringify(queriesWithResults));
    } catch (error) {
      console.error('Failed to save queries:', error);
    }
  },
  
  loadQueries: () => {
    try {
      const stored = localStorage.getItem('queries');
      if (stored) {
        const queries = JSON.parse(stored);
        set({ queries });
      }
    } catch (error) {
      console.error('Failed to load queries:', error);
    }
  },
}));

