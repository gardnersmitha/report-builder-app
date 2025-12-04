import { useEffect } from 'react';
import { useChat } from '../../hooks/useChat';
import { useReport } from '../../hooks/useReport';
import { Panel } from '../layout/Panel';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import './AgentChat.css';

export function AgentChat() {
  const { messages, sendMessage, isProcessing } = useChat();
  const { currentReport, createReport } = useReport();

  useEffect(() => {
    // Create a default report if none exists
    if (!currentReport) {
      createReport('My Report');
    }
  }, [currentReport, createReport]);

  return (
    <Panel title="Agent Assistant" className="agent-chat">
      <div className="agent-chat-content">
        <MessageList messages={messages} />
        {isProcessing && (
          <div className="agent-chat-processing">
            <div className="spinner-small"></div>
            <span>Agent is thinking...</span>
          </div>
        )}
        <MessageInput onSend={sendMessage} disabled={isProcessing} />
      </div>
    </Panel>
  );
}

