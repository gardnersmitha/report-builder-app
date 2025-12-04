import type { Meta, StoryObj } from '@storybook/react';
import { MessageList } from './MessageList';
import type { ChatMessage } from '../../types/chat';

const meta = {
  title: 'Chat/MessageList',
  component: MessageList,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof MessageList>;

export default meta;
type Story = StoryObj<typeof meta>;

const mockMessages: ChatMessage[] = [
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
  {
    id: '3',
    role: 'user',
    content: 'Add a bar chart widget',
    timestamp: new Date(Date.now() - 180000).toISOString(),
  },
  {
    id: '4',
    role: 'assistant',
    content: 'I\'ve added a bar chart widget to your report showing the sales data.',
    timestamp: new Date(Date.now() - 170000).toISOString(),
    metadata: {
      action: 'add_widget',
    },
  },
];

export const Empty: Story = {
  args: {
    messages: [],
  },
  decorators: [
    (Story) => (
      <div style={{ height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' }}>
        <Story />
      </div>
    ),
  ],
};

export const WithMessages: Story = {
  args: {
    messages: mockMessages,
  },
  decorators: [
    (Story) => (
      <div style={{ height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' }}>
        <Story />
      </div>
    ),
  ],
};

export const LongConversation: Story = {
  args: {
    messages: [
      ...mockMessages,
      {
        id: '5',
        role: 'user',
        content: 'Can you filter by region?',
        timestamp: new Date(Date.now() - 60000).toISOString(),
      },
      {
        id: '6',
        role: 'assistant',
        content: 'Sure! I\'ve updated the query to filter by region. The chart now shows data grouped by region.',
        timestamp: new Date(Date.now() - 50000).toISOString(),
        metadata: {
          action: 'update_query',
        },
      },
      {
        id: '7',
        role: 'user',
        content: 'Perfect, thanks!',
        timestamp: new Date(Date.now() - 10000).toISOString(),
      },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ height: '500px', border: '1px solid #e0e0e0', borderRadius: '8px' }}>
        <Story />
      </div>
    ),
  ],
};

