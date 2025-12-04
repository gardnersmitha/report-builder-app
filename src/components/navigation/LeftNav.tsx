import React from 'react';
import { useAppStore } from '../../store/appStore';
import './LeftNav.css';

export function LeftNav() {
  const { 
    currentView,
    setCurrentView
  } = useAppStore();

  return (
    <div className="left-nav">
      <nav className="left-nav-menu">
        <button
          className={`nav-item ${currentView === 'reports' ? 'active' : ''}`}
          onClick={() => setCurrentView('reports')}
        >
          <span>Reports</span>
        </button>
        <button
          className={`nav-item ${currentView === 'settings' ? 'active' : ''}`}
          onClick={() => setCurrentView('settings')}
        >
          <span>Settings</span>
        </button>
      </nav>
    </div>
  );
}

