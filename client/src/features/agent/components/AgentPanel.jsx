import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloseIcon,
  LoaderIcon,
  SparklesIcon,
} from '../../../components/Icons.jsx';
import { useVoiceInput } from '../../../hooks/useVoiceInput.js';
import { generateAgentPlan } from '../../../services/api.js';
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
  const [deadline, setDeadline] = useState('');
  const [dailyAvailableMinutes, setDailyAvailableMinutes] = useState('');
  const [showPlanOptions, setShowPlanOptions] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const endRef = useRef(null);

  const handleTranscriptReady = useCallback((transcript) => {
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
  }, []);

  const voice = useVoiceInput({ onTranscriptReady: handleTranscriptReady });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isGenerating]);

  const handleSelectPrompt = (prompt) => {
    if (isGenerating) return;
    if (voice.status === 'ready' || voice.status === 'error') {
      voice.resetVoiceState();
    }
    setDraft(prompt);
  };

  const handleSubmit = async () => {
    const trimmedGoal = draft.trim();
    if (!trimmedGoal || isGenerating) return;

    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      isSample: false,
      timestamp,
      content: trimmedGoal,
    };

    setMessages((prev) => [...prev, userMessage]);
    setDraft('');
    setIsGenerating(true);
    if (voice.status === 'ready') {
      voice.resetVoiceState();
    }

    try {
      const response = await generateAgentPlan({
        goal: trimmedGoal,
        deadline: deadline || undefined,
        dailyAvailableMinutes: dailyAvailableMinutes || undefined,
      });

      const plan = response?.plan;
      if (!plan || !Array.isArray(plan.tasks)) {
        throw new Error('Received an unexpected plan format from the server.');
      }

      const replyTimestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `plan-${Date.now()}`,
          role: 'assistant',
          isSample: false,
          timestamp: replyTimestamp,
          plan,
          model: response?.meta?.model || 'sarvam-105b',
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'system',
          tone: 'error',
          isSample: false,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          content:
            error?.message ||
            'Unable to reach the Momentum planning API. Make sure the backend server is running.',
        },
      ]);
    } finally {
      setIsGenerating(false);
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
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-[400px] flex-col border-l border-border-subtle bg-sidebar transition-transform duration-200 xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:translate-x-0 ${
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
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isGenerating ? 'bg-accent animate-pulse' : 'bg-emerald-400'
                  }`}
                />
                <span>
                  {isGenerating ? 'Generating plan...' : 'Sarvam 105B · Plan API'}
                </span>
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
          Enter a goal below to generate a live plan. Messages marked{' '}
          <span className="font-medium text-ink-secondary">Sample</span> are examples.
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((message) => (
            <AgentMessage key={message.id} message={message} />
          ))}

          {isGenerating && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2.5 rounded-xl border border-accent/25 bg-accent/10 px-3.5 py-3 text-xs text-sky-200"
            >
              <LoaderIcon className="h-4 w-4 shrink-0 animate-spin text-accent" />
              <span>Building your structured execution plan with Sarvam 105B...</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Suggested prompts & input */}
        <div className="space-y-3 border-t border-border-subtle bg-sidebar px-4 py-3.5">
          <SuggestedPrompts
            prompts={SUGGESTED_PROMPTS}
            onSelectPrompt={handleSelectPrompt}
          />

          <div>
            <button
              type="button"
              onClick={() => setShowPlanOptions((prev) => !prev)}
              className="text-[11px] font-medium text-ink-secondary transition-colors hover:text-ink"
            >
              {showPlanOptions ? '− Hide plan options' : '+ Add deadline or daily time'}
            </button>

            {showPlanOptions && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="block text-[10px] font-medium uppercase tracking-wide text-ink-muted">
                    Deadline (optional)
                  </span>
                  <input
                    type="date"
                    value={deadline}
                    disabled={isGenerating}
                    onChange={(event) => setDeadline(event.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-canvas/70 px-2.5 py-1.5 text-xs text-ink focus:border-accent/70 focus:outline-none disabled:opacity-60"
                  />
                </label>

                <label className="space-y-1">
                  <span className="block text-[10px] font-medium uppercase tracking-wide text-ink-muted">
                    Mins / day (optional)
                  </span>
                  <input
                    type="number"
                    min={15}
                    max={720}
                    step={15}
                    placeholder="e.g. 90"
                    value={dailyAvailableMinutes}
                    disabled={isGenerating}
                    onChange={(event) => setDailyAvailableMinutes(event.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-canvas/70 px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent/70 focus:outline-none disabled:opacity-60"
                  />
                </label>
              </div>
            )}
          </div>

          <AgentInput
            value={draft}
            onChange={setDraft}
            onSubmit={handleSubmit}
            voice={voice}
            isLoading={isGenerating}
          />
        </div>
      </aside>
    </>
  );
}
