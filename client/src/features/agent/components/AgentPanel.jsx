import { useCallback, useEffect, useRef, useState } from 'react';
import { CloseIcon, SparklesIcon } from '../../../components/Icons.jsx';
import { useVoiceInput } from '../../../hooks/useVoiceInput.js';
import {
  INITIAL_AGENT_MESSAGES,
  SUGGESTED_PROMPTS,
} from '../../workspace/data/demoData.js';
import { AgentInput } from './AgentInput.jsx';
import { AgentMessage } from './AgentMessage.jsx';
import { SuggestedPrompts } from './SuggestedPrompts.jsx';

export function AgentPanel({ isOpen, onClose }) {
  const [messages, setMessages] = useState(INITIAL_AGENT_MESSAGES);
  const [draft, setDraft] = useState('');
  const [noticeCount, setNoticeCount] = useState(0);
  const endRef = useRef(null);

  const handleTranscriptReady = useCallback((transcript) => {
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
  }, []);

  const voice = useVoiceInput({ onTranscriptReady: handleTranscriptReady });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const handleSelectPrompt = (prompt) => {
    if (voice.status === 'ready' || voice.status === 'error') {
      voice.resetVoiceState();
    }
    setDraft(prompt);
  };

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;

    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      isSample: false,
      timestamp,
      content: trimmed,
    };

    const noticeMessage = {
      id: `system-${Date.now()}-${noticeCount}`,
      role: 'system',
      isSample: false,
      timestamp,
      content:
        'Message recorded in the UI preview. Live Momentum Agent intelligence (Sarvam AI) will be connected in the next milestone — no automated response has been generated.',
    };

    setMessages((prev) => [...prev, userMessage, noticeMessage]);
    setNoticeCount((c) => c + 1);
    setDraft('');
    if (voice.status === 'ready') {
      voice.resetVoiceState();
    }
  };

  return (
    <>
      {/* Backdrop on smaller screens */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 xl:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Momentum Agent panel"
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-[380px] flex-col border-l border-border-subtle bg-sidebar transition-transform duration-200 xl:static xl:z-auto xl:w-[360px] xl:shrink-0 xl:translate-x-0 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <SparklesIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink leading-tight">
                Momentum Agent
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span>Preview · Live AI pending</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Momentum Agent panel"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-elevated hover:text-ink xl:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Sample conversation divider notice */}
        <div className="border-b border-border-subtle/70 bg-surface/40 px-4 py-2 text-[11px] text-ink-muted">
          Example exchange below is clearly labelled as <span className="text-ink-secondary font-medium">Sample</span> content.
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((message) => (
            <AgentMessage key={message.id} message={message} />
          ))}
          <div ref={endRef} />
        </div>

        {/* Suggested prompts & input */}
        <div className="space-y-3 border-t border-border-subtle bg-sidebar px-4 py-3.5">
          <SuggestedPrompts
            prompts={SUGGESTED_PROMPTS}
            onSelectPrompt={handleSelectPrompt}
          />
          <AgentInput
            value={draft}
            onChange={setDraft}
            onSubmit={handleSubmit}
            voice={voice}
          />
        </div>
      </aside>
    </>
  );
}
