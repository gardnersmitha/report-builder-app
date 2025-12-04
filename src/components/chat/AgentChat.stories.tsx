import type { Meta, StoryObj } from '@storybook/react';
import { AgentChat } from './AgentChat';
import { useAppStore } from '../../store/appStore';
import type { Report } from '../../types/report';

const meta = {
  title: 'Chat/AgentChat',
  component: AgentChat,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof AgentChat>;

export default meta;
type Story = StoryObj<typeof meta>;

const mockReport: Report = {
  id: '1',
  name: 'My Report',
  widgets: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const Default: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setCurrentReport(mockReport);
      store.messages = [];
      return (
        <div style={{ width: '600px', height: '700px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const WithMessages: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setCurrentReport(mockReport);
      store.messages = [
        {
          id: '1',
          role: 'user',
          content: 'Show me sales data for Q4',
          timestamp: new Date(Date.now() - 300000).toISOString(),
        },
        {
          id: '2',
          role: 'assistant',
          content: 'I\'ll help you create a query to show sales data for Q4. Let me build that for you.',
          timestamp: new Date(Date.now() - 290000).toISOString(),
          metadata: {
            action: 'create_query',
          },
        },
      ];
      return (
        <div style={{ width: '600px', height: '700px' }}>
          <Story />
        </div>
      );
    },
  ],
};

export const Processing: Story = {
  decorators: [
    (Story) => {
      const store = useAppStore.getState();
      store.setCurrentReport(mockReport);
      store.messages = [
        {
          id: '1',
          role: 'user',
          content: 'Add a bar chart widget',
          timestamp: new Date(Date.now() - 10000).toISOString(),
        },
      ];
      // Note: isProcessing state comes from useChat hook, which might need additional mocking
      return (
        <div style={{ width: '600px', height: '700px' }}>
          <Story />
        </div>
      );
    },
  ],
};

