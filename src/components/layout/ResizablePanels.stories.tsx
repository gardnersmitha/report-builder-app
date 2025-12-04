import type { Meta, StoryObj } from '@storybook/react';
import { ResizablePanels } from './ResizablePanels';

const meta = {
  title: 'Layout/ResizablePanels',
  component: ResizablePanels,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof ResizablePanels>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    leftPanel: (
      <div style={{ padding: '20px', background: '#f0f0f0', height: '100%' }}>
        <h3>Left Panel</h3>
        <p>This is the left panel content.</p>
      </div>
    ),
    centerPanel: (
      <div style={{ padding: '20px', background: '#ffffff', height: '100%' }}>
        <h3>Center Panel</h3>
        <p>This is the center panel content.</p>
      </div>
    ),
    rightPanel: (
      <div style={{ padding: '20px', background: '#f0f0f0', height: '100%' }}>
        <h3>Right Panel</h3>
        <p>This is the right panel content.</p>
      </div>
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ width: '100vw', height: '600px' }}>
        <Story />
      </div>
    ),
  ],
};

export const NavigationLayout: Story = {
  args: {
    leftPanel: (
      <div style={{ padding: '20px', background: '#1a1a1a', color: 'white', height: '100%' }}>
        <h3>Navigation</h3>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          <li style={{ padding: '8px 0', cursor: 'pointer' }}>Reports</li>
          <li style={{ padding: '8px 0', cursor: 'pointer' }}>Settings</li>
          <li style={{ padding: '8px 0', cursor: 'pointer' }}>Data Sources</li>
        </ul>
      </div>
    ),
    centerPanel: (
      <div style={{ padding: '20px', background: '#ffffff', height: '100%' }}>
        <h3>Main Content</h3>
        <p>This is the main content area where reports and data are displayed.</p>
      </div>
    ),
    rightPanel: (
      <div style={{ padding: '20px', background: '#f5f5f5', height: '100%' }}>
        <h3>Sidebar</h3>
        <p>Additional information or controls can go here.</p>
      </div>
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ width: '100vw', height: '600px' }}>
        <Story />
      </div>
    ),
  ],
};

