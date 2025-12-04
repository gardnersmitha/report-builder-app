import type { Meta, StoryObj } from '@storybook/react';
import { MessageInput } from './MessageInput';
import { fn } from '@storybook/test';

const meta = {
  title: 'Chat/MessageInput',
  component: MessageInput,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    onSend: { action: 'message sent' },
    disabled: {
      control: 'boolean',
    },
  },
} satisfies Meta<typeof MessageInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    onSend: fn(),
    disabled: false,
  },
};

export const Disabled: Story = {
  args: {
    onSend: fn(),
    disabled: true,
  },
};

export const WithPlaceholder: Story = {
  args: {
    onSend: fn(),
    disabled: false,
  },
};

