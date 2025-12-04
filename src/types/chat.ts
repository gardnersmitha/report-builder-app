export type MessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  metadata?: {
    queryId?: string;
    widgetId?: string;
    action?: 'query' | 'addWidget' | 'updateWidget' | 'removeWidget' | 'discover' | 'tool_call';
  };
}

export interface AgentAction {
  type: 'query' | 'addWidget' | 'updateWidget' | 'removeWidget' | 'suggest';
  payload: any;
}

