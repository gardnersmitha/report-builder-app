import type { Meta, StoryObj } from '@storybook/react';
import { Panel } from './Panel';

const meta = {
  title: 'Layout/Panel',
  component: Panel,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
    },
    className: {
      control: 'text',
    },
  },
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: 'Panel Title',
    children: 'This is the panel content. You can put any content here.',
  },
};

export const WithoutTitle: Story = {
  args: {
    children: 'This panel has no title.',
  },
};

export const WithRichContent: Story = {
  args: {
    title: 'Rich Content Panel',
    children: (
      <div>
        <p>This panel contains rich content with multiple elements.</p>
        <ul>
          <li>Item 1</li>
          <li>Item 2</li>
          <li>Item 3</li>
        </ul>
        <button>Action Button</button>
      </div>
    ),
  },
};

export const CustomClassName: Story = {
  args: {
    title: 'Custom Styled Panel',
    className: 'custom-panel',
    children: 'This panel has a custom className applied.',
  },
};

