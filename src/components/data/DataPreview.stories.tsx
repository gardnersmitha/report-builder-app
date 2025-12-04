import type { Meta, StoryObj } from '@storybook/react';
import { DataPreview } from './DataPreview';
import { useAppStore } from '../../store/appStore';
import type { Query } from '../../types/query';

const meta = {
  title: 'Data/DataPreview',
  component: DataPreview,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof DataPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

const mockQuery: Query = {
  id: 'q1',
  sql: 'SELECT month, sales, revenue FROM sales_data WHERE year = 2024 ORDER BY month',
  name: 'Sales Data Query',
  executedAt: new Date().toISOString(),
  result: {
    columns: ['month', 'sales', 'revenue'],
    rows: [
      ['January', 1200, 45000],
      ['February', 1500, 56000],
      ['March', 1800, 67000],
      ['April', 2000, 75000],
      ['May', 2200, 82000],
      ['June', 2500, 94000],
    ],
    rowCount: 6,
    executionTime: 0.5,
  },
  status: 'success',
};

export const WithQuery: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQuery);
      store.addQuery(mockQuery);
      store.setUseMockData(false);
      return (
        <div style={{ width: '100%', height: '700px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const WithMockData: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQuery);
      store.addQuery(mockQuery);
      store.setUseMockData(true);
      return (
        <div style={{ width: '100%', height: '700px' }}>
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
      store.setUseMockData(false);
      return (
        <div style={{ width: '100%', height: '400px' }}>
          <Story />
        </div>
      );
    },
  ],
};

