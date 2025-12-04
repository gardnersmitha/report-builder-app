import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import type { ReactNode } from 'react';

interface ResizablePanelsProps {
  leftPanel: ReactNode;
  centerPanel: ReactNode;
  rightPanel: ReactNode;
}

export function ResizablePanels({ leftPanel, centerPanel, rightPanel }: ResizablePanelsProps) {
  const hasCenterPanel = centerPanel !== null && centerPanel !== undefined;
  
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', minHeight: '100%' }}>
      <PanelGroup direction="horizontal" style={{ width: '100%', height: '100%' }}>
        <Panel defaultSize={hasCenterPanel ? 33 : 50} minSize={20} style={{ height: '100%' }}>
          {leftPanel}
        </Panel>
        {hasCenterPanel && (
          <>
            <PanelResizeHandle />
            <Panel defaultSize={34} minSize={20} style={{ height: '100%' }}>
              {centerPanel}
            </Panel>
            <PanelResizeHandle />
          </>
        )}
        <Panel defaultSize={hasCenterPanel ? 33 : 50} minSize={20} style={{ height: '100%' }}>
          {rightPanel}
        </Panel>
      </PanelGroup>
    </div>
  );
}

