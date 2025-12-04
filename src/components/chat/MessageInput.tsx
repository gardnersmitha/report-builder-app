import { useState } from 'react';
import type { FormEvent } from 'react';
import './MessageInput.css';

interface MessageInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export function MessageInput({ onSend, disabled = false }: MessageInputProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      onSend(input.trim());
      setInput('');
    }
  };

  return (
    <form className="message-input-form" onSubmit={handleSubmit}>
      <input
        type="text"
        className="message-input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Ask the agent to create queries, add widgets, or modify your report..."
        disabled={disabled}
      />
      <button
        type="submit"
        className="message-send-button"
        disabled={disabled || !input.trim()}
      >
        Send
      </button>
    </form>
  );
}

