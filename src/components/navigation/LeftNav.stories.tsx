import type { Meta, StoryObj } from '@storybook/react';
import { LeftNav } from './LeftNav';
import { useAppStore } from '../../store/appStore';
import type { Report } from '../../types/report';

const meta = {
  title: 'Navigation/LeftNav',
  component: LeftNav,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof LeftNav>;

export default meta;
type Story = StoryObj<typeof meta>;

// Mock reports for stories
const mockReports: Report[] = [
  {
    id: '1',
    name: 'Sales Report Q4',
    widgets: [
      { id: 'w1', type: 'chart', title: 'Sales Chart', queryId: 'q1', chartType: 'bar', config: {} },
    ],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: '2',
    name: 'User Analytics',
    widgets: [
      { id: 'w2', type: 'grid', title: 'User Table', queryId: 'q2', config: {} },
      { id: 'w3', type: 'chart', title: 'Growth Chart', queryId: 'q2', chartType: 'line', config: {} },
    ],
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: '3',
    name: 'Revenue Dashboard',
    widgets: [],
    createdAt: new Date(Date.now() - 259200000).toISOString(),
    updatedAt: new Date(Date.now() - 259200000).toISOString(),
  },
];

export const Default: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      // Set up initial state
      store.setCurrentView('reports');
      store.setCurrentReport(null);
      // Mock loadReports to set reports
      const originalLoadReports = store.loadReports;
      store.loadReports = () => {
        // Directly set reports in store
        mockReports.forEach(report => {
          const existing = store.reports.find(r => r.id === report.id);
          if (!existing) {
            store.reports.push(report);
          }
        });
      };
      store.loadReports();
      
      return (
        <div style={{ width: '300px', height: '100vh', borderRight: '1px solid #e0e0e0' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const WithSelectedReport: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setCurrentView('reports');
      store.loadReports = () => {
        mockReports.forEach(report => {
          const existing = store.reports.find(r => r.id === report.id);
          if (!existing) {
            store.reports.push(report);
          }
        });
      };
      store.loadReports();
      store.setCurrentReport(mockReports[0]);
      
      return (
        <div style={{ width: '300px', height: '100vh', borderRight: '1px solid #e0e0e0' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const EmptyReports: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setCurrentView('reports');
      store.setCurrentReport(null);
      store.reports = [];
      
      return (
        <div style={{ width: '300px', height: '100vh', borderRight: '1px solid #e0e0e0' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const SettingsView: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setCurrentView('settings');
      store.loadReports = () => {
        mockReports.forEach(report => {
          const existing = store.reports.find(r => r.id === report.id);
          if (!existing) {
            store.reports.push(report);
          }
        });
      };
      store.loadReports();
      
      return (
        <div style={{ width: '300px', height: '100vh', borderRight: '1px solid #e0e0e0' }}>
          <Story />
        </div>
      );
    },
  ],
};

