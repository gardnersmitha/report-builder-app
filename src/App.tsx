import { useEffect } from 'react';
import { LeftNav } from './components/navigation/LeftNav';
import { ResizablePanels } from './components/layout/ResizablePanels';
import { ReportViewer } from './components/report/ReportViewer';
import { DataPreview } from './components/data/DataPreview';
import { ChartEditor } from './components/report/ChartEditor';
import { AgentChat } from './components/chat/AgentChat';
import { SettingsPage } from './components/settings/SettingsPage';
import { useAppStore } from './store/appStore';
import { bigQueryService } from './services/BigQueryService';
import './App.css';

function App() {
  const { 
    loadBigQueryConfig, 
    bigQueryConfig, 
    useMockData,
    currentView,
    loadReports,
    loadQueries,
    activeQuery,
    selectedWidget
  } = useAppStore();

  // Load data on app startup
  useEffect(() => {
    loadBigQueryConfig();
    loadReports();
    loadQueries(); // Load persisted queries so widgets can find their data
  }, [loadBigQueryConfig, loadReports, loadQueries]);

  // Sync BigQueryService with store config
  useEffect(() => {
    bigQueryService.setConfig(bigQueryConfig);
    bigQueryService.setUseMockData(useMockData);
  }, [bigQueryConfig, useMockData]);

  // Render content based on current view
  const renderMainContent = () => {
    if (currentView === 'settings') {
      return (
        <div style={{ width: '100%', height: '100%', minHeight: '100%' }}>
          <SettingsPage />
        </div>
      );
    }
    
    // Default to reports view with the three-panel layout
    // Show ChartEditor if a chart widget is selected, otherwise show DataPreview if there's a query
    const hasSelectedChart = selectedWidget && selectedWidget.type === 'chart';
    const hasQueryResults = activeQuery && activeQuery.result;
    
    let centerPanel = null;
    if (hasSelectedChart) {
      centerPanel = <ChartEditor />;
    } else if (hasQueryResults) {
      centerPanel = <DataPreview />;
    }
    
    return (
      <ResizablePanels
        leftPanel={<ReportViewer />}
        centerPanel={centerPanel}
        rightPanel={<AgentChat />}
      />
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100vw', height: '100vh', overflow: 'hidden', minHeight: '100vh' }}>
      <div className="app-title-bar">
        <h1>Report Builder</h1>
      </div>
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>
        <LeftNav />
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minWidth: 0, height: '100%', minHeight: '100%' }}>
          {renderMainContent()}
        </div>
      </div>
    </div>
  );
}

export default App;
