import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloseIcon,
  LoaderIcon,
  SparklesIcon,
} from '../../../components/Icons.jsx';
import { useVoiceInput } from '../../../hooks/useVoiceInput.js';
import { generateAgentPlan, getPlan, getPlans } from '../../../services/api.js';
import {
  INITIAL_AGENT_MESSAGES,
  SUGGESTED_PROMPTS,
} from '../../workspace/data/demoData.js';
import { AgentInput } from './AgentInput.jsx';
import { AgentMessage } from './AgentMessage.jsx';
import { SuggestedPrompts } from './SuggestedPrompts.jsx';

export function AgentPanel({ isOpen, onClose, focusTrigger, onPlanSaved }) {
  const [messages, setMessages] = useState(INITIAL_AGENT_MESSAGES);
  const [hasUserSentMessage, setHasUserSentMessage] = useState(false);
  const [draft, setDraft] = useState('');
  const [deadline, setDeadline] = useState('');
  const [availableTime, setAvailableTime] = useState('');
  const [timeScope, setTimeScope] = useState('daily'); // 'daily' | 'total'
  const [pendingClarification, setPendingClarification] = useState(null);
  const [showPlanOptions, setShowPlanOptions] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [savedPlans, setSavedPlans] = useState([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [openingPlanId, setOpeningPlanId] = useState('');

  const scrollContainerRef = useRef(null);
  const inputRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const shouldForceScrollRef = useRef(false);

  const handleTranscriptReady = useCallback((transcript) => {
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
  }, []);

  const voice = useVoiceInput({ onTranscriptReady: handleTranscriptReady });

  const loadSavedPlans = useCallback(async () => {
    setIsLoadingPlans(true);
    setPlansError('');
    try {
      setSavedPlans(await getPlans());
    } catch (error) {
      setPlansError(error?.message || 'Could not load your saved plans.');
    } finally {
      setIsLoadingPlans(false);
    }
  }, []);

  useEffect(() => {
    loadSavedPlans();
  }, [loadSavedPlans]);

  useEffect(() => {
    if (focusTrigger) {
      inputRef.current?.focus();
    }
  }, [focusTrigger]);

  const handleMessagesScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 120;
  }, []);

  // Scroll only the message container itself (never scrollIntoView on the page).
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (shouldForceScrollRef.current || isNearBottomRef.current) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: shouldForceScrollRef.current ? 'smooth' : 'auto',
      });
      shouldForceScrollRef.current = false;
    }
  }, [messages.length, isGenerating]);

  const handleSelectPrompt = (prompt) => {
    if (isGenerating) return;
    if (voice.status === 'ready' || voice.status === 'error') {
      voice.resetVoiceState();
    }
    setDraft(prompt);
    inputRef.current?.focus();
  };

  const handleOpenSavedPlan = async (planId) => {
    setOpeningPlanId(planId);
    try {
      const plan = await getPlan(planId);
      shouldForceScrollRef.current = true;
      setMessages((previous) => [
        ...previous,
        {
          id: `saved-plan-${plan._id}-${Date.now()}`,
          role: 'assistant',
          isSample: false,
          timestamp: new Date(plan.generatedAt || Date.now()).toLocaleDateString(),
          plan,
          model: 'sarvam-105b',
        },
      ]);
    } catch (error) {
      setPlansError(error?.message || 'Could not open this saved plan.');
    } finally {
      setOpeningPlanId('');
    }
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

    shouldForceScrollRef.current = true;
    setHasUserSentMessage(true);
    setMessages((prev) => [...prev, userMessage]);
    setDraft('');
    setIsGenerating(true);
    if (voice.status === 'ready') {
      voice.resetVoiceState();
    }

    try {
      let requestGoal = trimmedGoal;
      let requestDeadline = deadline || undefined;
      let requestDaily;
      let requestTotal;

      // Preserve deadline & duration context when the user replies to a daily-vs-total follow-up.
      if (pendingClarification) {
        const lower = trimmedGoal.toLowerCase();
        const answeredDaily = /\b(per\s+day|daily|every\s+day|each\s+day|a\s+day)\b/.test(lower);
        const answeredTotal = /\b(total|overall|altogether|in\s+total)\b/.test(lower);

        if (answeredDaily && !answeredTotal) {
          requestGoal = pendingClarification.goal;
          requestDeadline = pendingClarification.deadline || requestDeadline;
          requestDaily = pendingClarification.extractedMinutes;
          setPendingClarification(null);
        } else if (answeredTotal && !answeredDaily) {
          requestGoal = pendingClarification.goal;
          requestDeadline = pendingClarification.deadline || requestDeadline;
          requestTotal = pendingClarification.extractedMinutes;
          setPendingClarification(null);
        }
      }

      if (requestDaily === undefined && requestTotal === undefined && availableTime.trim()) {
        if (timeScope === 'total') {
          requestTotal = availableTime.trim();
        } else {
          requestDaily = availableTime.trim();
        }
      }

      const response = await generateAgentPlan({
        goal: requestGoal,
        deadline: requestDeadline,
        dailyAvailableMinutes: requestDaily,
        totalAvailableMinutes: requestTotal,
      });

      if (response?.needsClarification && response?.clarificationQuestion) {
        setPendingClarification({
          goal: response.context?.goal || requestGoal,
          deadline: response.context?.deadline || requestDeadline || null,
          extractedMinutes: response.extractedMinutes,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `clarify-${Date.now()}`,
            role: 'assistant',
            isSample: false,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            content: response.clarificationQuestion,
          },
        ]);
        return;
      }

      const plan = response?.plan;
      if (!plan || !Array.isArray(plan.tasks)) {
        throw new Error('Received an unexpected plan format from the server.');
      }

      setPendingClarification(null);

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
      setSavedPlans((previous) => [plan, ...previous.filter((item) => item._id !== plan._id)]);
      onPlanSaved?.(response);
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
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[1px] xl:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Momentum AI Agent panel"
        className={`fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-[540px] min-h-0 flex-col overflow-hidden bg-surface shadow-lg transition-transform duration-200 xl:static xl:z-auto xl:h-full xl:w-[56%] xl:max-w-[740px] xl:shrink-0 xl:translate-x-0 xl:rounded-2xl xl:border xl:border-border-subtle xl:shadow-[0_2px_12px_rgba(23,34,56,0.04)] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Soft mint header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border-subtle bg-mint-pale px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-mint-soft text-primary-deep">
              <SparklesIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight text-ink">Momentum AI</h2>
              <p className="flex items-center gap-1.5 text-[11px] text-primary-deep">
                <span
                  className={`h-1.5 w-1.5 rounded-full bg-primary ${
                    isGenerating ? 'animate-pulse' : ''
                  }`}
                />
                <span>
                  {isGenerating ? 'Creating your plan...' : 'Ready'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Momentum AI panel"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-mint-soft hover:text-ink xl:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Independent scrolling message list */}
        <div
          ref={scrollContainerRef}
          onScroll={handleMessagesScroll}
          className="scroll-region min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5"
        >
          <section className="rounded-xl border border-border-subtle bg-surface-subtle/60 p-3" aria-label="Saved AI plans">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-ink">Saved plans</h3>
              <button type="button" onClick={loadSavedPlans} disabled={isLoadingPlans} className="text-[10px] font-semibold text-primary-deep disabled:opacity-50">
                {isLoadingPlans ? 'Loading…' : 'Refresh'}
              </button>
            </div>
            {plansError && <p className="mt-2 text-[11px] text-[#a13b24]" role="alert">{plansError}</p>}
            {!isLoadingPlans && !plansError && savedPlans.length === 0 && (
              <p className="mt-1.5 text-[11px] text-ink-secondary">Your generated plans will be saved here.</p>
            )}
            {savedPlans.length > 0 && (
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {savedPlans.slice(0, 8).map((plan) => (
                  <button
                    key={plan._id}
                    type="button"
                    disabled={openingPlanId === plan._id}
                    onClick={() => handleOpenSavedPlan(plan._id)}
                    className="min-w-[150px] max-w-[210px] rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-left transition-colors hover:border-primary disabled:opacity-60"
                  >
                    <span className="block truncate text-[11px] font-semibold text-ink">{plan.planTitle}</span>
                    <span className="mt-0.5 block text-[10px] text-ink-muted">
                      {openingPlanId === plan._id ? 'Opening…' : new Date(plan.generatedAt).toLocaleDateString()}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {messages.map((message) => (
            <AgentMessage key={message.id} message={message} />
          ))}

          {isGenerating && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2.5 rounded-xl border border-mint-soft bg-mint-pale px-4 py-3 text-xs font-medium text-primary-deep"
            >
              <LoaderIcon className="h-4 w-4 shrink-0 animate-spin text-primary" />
              <span>Building your personalised plan with Sarvam 105B...</span>
            </div>
          )}
        </div>

        {/* Fixed bottom composer area */}
        <div className="shrink-0 space-y-2.5 border-t border-border-subtle bg-surface px-4 py-3 sm:px-5">
          {!hasUserSentMessage && (
            <SuggestedPrompts
              prompts={SUGGESTED_PROMPTS}
              onSelectPrompt={handleSelectPrompt}
            />
          )}

          <div>
            <button
              type="button"
              onClick={() => setShowPlanOptions((prev) => !prev)}
              className="text-[11px] font-medium text-ink-muted transition-colors hover:text-ink-secondary"
            >
              {showPlanOptions ? '− Hide deadline / daily time' : '+ Add deadline or daily time'}
            </button>

            {showPlanOptions && (
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                    Deadline (optional)
                  </span>
                  <input
                    type="date"
                    value={deadline}
                    disabled={isGenerating}
                    onChange={(event) => setDeadline(event.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </label>

                <label className="space-y-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                    Time available
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. 6 hours, 90 mins"
                    value={availableTime}
                    disabled={isGenerating}
                    onChange={(event) => setAvailableTime(event.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </label>

                <label className="space-y-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                    Time scope
                  </span>
                  <select
                    value={timeScope}
                    disabled={isGenerating}
                    onChange={(event) => setTimeScope(event.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-primary focus:outline-none disabled:opacity-60"
                  >
                    <option value="daily">Per day</option>
                    <option value="total">Total time</option>
                  </select>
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
            inputRef={inputRef}
          />
        </div>
      </aside>
    </>
  );
}
