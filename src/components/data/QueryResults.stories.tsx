import type { Meta, StoryObj } from '@storybook/react';
import { QueryResults } from './QueryResults';
import { useAppStore } from '../../store/appStore';
import type { Query } from '../../types/query';

const meta = {
  title: 'Data/QueryResults',
  component: QueryResults,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof QueryResults>;

export default meta;
type Story = StoryObj<typeof meta>;

const mockQueryWithResults: Query = {
  id: 'q1',
  sql: 'SELECT month, sales, revenue, region FROM sales_data ORDER BY month',
  name: 'Sales Data Query',
  executedAt: new Date().toISOString(),
  result: {
    columns: ['month', 'sales', 'revenue', 'region'],
    rows: [
      ['January', 1200, 45000, 'North'],
      ['February', 1500, 56000, 'North'],
      ['March', 1800, 67000, 'South'],
      ['April', 2000, 75000, 'South'],
      ['May', 2200, 82000, 'East'],
      ['June', 2500, 94000, 'East'],
      ['July', 2800, 105000, 'West'],
      ['August', 3000, 112000, 'West'],
    ],
    rowCount: 8,
    executionTime: 0.5,
  },
  status: 'success',
};

const mockQueryRunning: Query = {
  id: 'q2',
  sql: 'SELECT * FROM large_table',
  name: 'Running Query',
  status: 'running',
};

const mockQueryError: Query = {
  id: 'q3',
  sql: 'SELECT * FROM non_existent_table',
  name: 'Error Query',
  status: 'error',
  error: 'Table "non_existent_table" does not exist',
};

export const WithResults: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQueryWithResults);
      store.addQuery(mockQueryWithResults);
      return (
        <div style={{ width: '100%', height: '600px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const Running: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQueryRunning);
      store.addQuery(mockQueryRunning);
      return (
        <div style={{ width: '100%', height: '400px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const Error: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQueryError);
      store.addQuery(mockQueryError);
      return (
        <div style={{ width: '100%', height: '400px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const NoQuery: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(null);
      return (
        <div style={{ width: '100%', height: '400px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const LargeDataset: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      // Generate a larger dataset
      const largeRows: any[][] = [];
      for (let i = 0; i < 100; i++) {
        largeRows.push([
          `Month ${i + 1}`,
          Math.floor(Math.random() * 5000),
          Math.floor(Math.random() * 200000),
          ['North', 'South', 'East', 'West'][Math.floor(Math.random() * 4)],
        ]);
      }
      const largeQuery: Query = {
        ...mockQueryWithResults,
        id: 'q4',
        result: {
          columns: mockQueryWithResults.result!.columns,
          rows: largeRows,
          rowCount: 100,
          executionTime: 1.2,
        },
      };
      store.setActiveQuery(largeQuery);
      store.addQuery(largeQuery);
      return (
        <div style={{ width: '100%', height: '600px' }}>
          <Story />
        </div>
      );
    },
  ],
};

