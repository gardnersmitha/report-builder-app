import type { Meta, StoryObj } from '@storybook/react';
import { ReportWidget } from './ReportWidget';
import { useAppStore } from '../../store/appStore';
import type { ReportWidget as ReportWidgetType } from '../../types/report';
import type { Query } from '../../types/query';

const meta = {
  title: 'Report/ReportWidget',
  component: ReportWidget,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof ReportWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

// Mock query result
const mockQueryResult = {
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
};

const mockQuery: Query = {
  id: 'q1',
  sql: 'SELECT month, sales, revenue FROM sales_data ORDER BY month',
  name: 'Sales Data Query',
  executedAt: new Date().toISOString(),
  result: mockQueryResult,
  status: 'success',
};

const gridWidget: ReportWidgetType = {
  id: 'w1',
  type: 'grid',
  title: 'Sales Data Table',
  queryId: 'q1',
  config: {},
};

const barChartWidget: ReportWidgetType = {
  id: 'w2',
  type: 'chart',
  title: 'Sales by Month',
  queryId: 'q1',
  chartType: 'bar',
  config: {
    xAxis: 'month',
    yAxis: ['sales'],
  },
};

const lineChartWidget: ReportWidgetType = {
  id: 'w3',
  type: 'chart',
  title: 'Revenue Trend',
  queryId: 'q1',
  chartType: 'line',
  config: {
    xAxis: 'month',
    yAxis: ['revenue'],
  },
};

const pieChartWidget: ReportWidgetType = {
  id: 'w4',
  type: 'chart',
  title: 'Sales Distribution',
  queryId: 'q1',
  chartType: 'pie',
  config: {
    xAxis: 'month',
    yAxis: ['sales'],
  },
};

export const GridWidget: Story = {
  args: {
    widget: gridWidget,
  },
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQuery);
      store.addQuery(mockQuery);
      return (
        <div style={{ width: '800px', height: '500px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const BarChartWidget: Story = {
  args: {
    widget: barChartWidget,
  },
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQuery);
      store.addQuery(mockQuery);
      return (
        <div style={{ width: '800px', height: '500px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const LineChartWidget: Story = {
  args: {
    widget: lineChartWidget,
  },
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQuery);
      store.addQuery(mockQuery);
      return (
        <div style={{ width: '800px', height: '500px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const PieChartWidget: Story = {
  args: {
    widget: pieChartWidget,
  },
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(mockQuery);
      store.addQuery(mockQuery);
      return (
        <div style={{ width: '800px', height: '500px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const NoData: Story = {
  args: {
    widget: gridWidget,
  },
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setActiveQuery(null);
      return (
        <div style={{ width: '800px', height: '500px' }}>
          <Story />
        </div>
      );
    },
  ],
};

