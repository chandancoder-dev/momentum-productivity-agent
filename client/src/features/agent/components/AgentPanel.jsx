import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloseIcon,
  LoaderIcon,
  SparklesIcon,
  TrashIcon,
} from '../../../components/Icons.jsx';
import { useVoiceInput } from '../../../hooks/useVoiceInput.js';
import { deletePlan, generateAgentPlan, getPlan, getPlans } from '../../../services/api.js';
import { associatePlanLanguage, detectLanguageCode } from '../../../utils/planLanguage.js';
import { buildPlanLengthFollowUpGoal } from '../../../utils/planLengthFollowUp.js';
import { DocumentPlanDialog } from './DocumentPlanDialog.jsx';
import { LiveVoicePanel } from './LiveVoicePanel.jsx';
import {
  INITIAL_AGENT_MESSAGES,
  SUGGESTED_PROMPTS,
} from '../../workspace/data/demoData.js';
import { AgentInput } from './AgentInput.jsx';
import { AgentMessage } from './AgentMessage.jsx';
import { SuggestedPrompts } from './SuggestedPrompts.jsx';

export function AgentPanel({ isOpen, onClose, focusTrigger, onPlanSaved, onPlanDeleted }) {
  const [messages, setMessages] = useState(INITIAL_AGENT_MESSAGES);
  const [hasUserSentMessage, setHasUserSentMessage] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftLanguageCode, setDraftLanguageCode] = useState(null);
  const [requiresLanguageChoice, setRequiresLanguageChoice] = useState(false);
  const [deadline, setDeadline] = useState('');
  const [availableTime, setAvailableTime] = useState('');
  const [timeScope, setTimeScope] = useState('daily'); // 'daily' | 'total'
  const [pendingClarification, setPendingClarification] = useState(null);
  const [pendingPlanLength, setPendingPlanLength] = useState(null);
  const [agentMode, setAgentMode] = useState('text');
  const [showPlanOptions, setShowPlanOptions] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [savedPlans, setSavedPlans] = useState([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [openingPlanId, setOpeningPlanId] = useState('');
  const [deletingPlanId, setDeletingPlanId] = useState('');
  const [selectedSavedPlanId, setSelectedSavedPlanId] = useState('');
  const [plansNotice, setPlansNotice] = useState('');
  const [isDocumentFlowOpen, setIsDocumentFlowOpen] = useState(false);

  const scrollContainerRef = useRef(null);
  const inputRef = useRef(null);
  const savedPlansRequestRef = useRef(0);
  const isNearBottomRef = useRef(true);
  const shouldForceScrollRef = useRef(false);

  const handleTranscriptReady = useCallback((transcript, languageCode) => {
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    setDraftLanguageCode(languageCode || detectLanguageCode(transcript));
    setRequiresLanguageChoice(false);
  }, []);

  const handleDraftChange = useCallback((value) => {
    setDraft(value);
    setDraftLanguageCode(detectLanguageCode(value));
    setRequiresLanguageChoice(false);
  }, []);

  const voice = useVoiceInput({ onTranscriptReady: handleTranscriptReady });

  const loadSavedPlans = useCallback(async () => {
    const requestId = ++savedPlansRequestRef.current;
    setIsLoadingPlans(true);
    setPlansError('');
    try {
      const plans = await getPlans();
      if (requestId === savedPlansRequestRef.current) {
        setSavedPlans(plans.map(associatePlanLanguage));
      }
    } catch (error) {
      if (requestId === savedPlansRequestRef.current) {
        setPlansError(error?.message || 'Could not load your saved plans.');
      }
    } finally {
      if (requestId === savedPlansRequestRef.current) setIsLoadingPlans(false);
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
    setDraftLanguageCode(null);
    setRequiresLanguageChoice(false);
    inputRef.current?.focus();
  };

  const handleSelectAgentMode = (mode) => {
    if (mode === 'voice') {
      if (voice.status === 'stopped' || voice.status === 'transcribing') return;
      if (voice.status === 'recording') voice.cancelRecording();
      if (voice.status === 'ready' || voice.status === 'error') voice.resetVoiceState();
    }
    setAgentMode(mode);
  };

  const handleCloseAgent = () => {
    setAgentMode('text');
    onClose();
  };

  const handleOpenSavedPlan = async (planId) => {
    if (deletingPlanId === planId) return;
    setOpeningPlanId(planId);
    setPlansError('');
    setPlansNotice('');
    try {
      const plan = associatePlanLanguage(await getPlan(planId));
      setSelectedSavedPlanId(planId);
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

  const handleDeleteSavedPlan = async (plan) => {
    if (!plan?._id || deletingPlanId) return;
    const confirmed = window.confirm(
      `Delete “${plan.planTitle}” and its tasks? Its goal will be removed only if no other saved plan uses it.`,
    );
    if (!confirmed) return;

    setDeletingPlanId(plan._id);
    setPlansError('');
    setPlansNotice('');
    try {
      await deletePlan(plan._id);
      savedPlansRequestRef.current += 1;
      setIsLoadingPlans(false);
      setSavedPlans((current) => current.filter((item) => item._id !== plan._id));
      const isCurrentlyOpen = selectedSavedPlanId === plan._id;
      if (isCurrentlyOpen || messages.some((message) => message.plan?._id === plan._id)) {
        if (isCurrentlyOpen) setSelectedSavedPlanId('');
        shouldForceScrollRef.current = true;
        setMessages((current) => [
          ...current.filter((message) => message.plan?._id !== plan._id),
          ...(isCurrentlyOpen
            ? [{
                id: `deleted-plan-${plan._id}-${Date.now()}`,
                role: 'assistant',
                isSample: false,
                timestamp: new Date().toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
                content: 'That saved plan was deleted. Choose another saved plan or create a new one.',
              }]
            : []),
        ]);
      }
      setPlansNotice('Saved plan deleted.');
      await onPlanDeleted?.();
    } catch (error) {
      setPlansError(error?.message || 'Could not delete this saved plan. Please try again.');
    } finally {
      setDeletingPlanId('');
    }
  };

  const handleDocumentPlanCreated = (response) => {
    const plan = associatePlanLanguage(response.plan);
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setHasUserSentMessage(true);
    setMessages((previous) => [
      ...previous,
      {
        id: `document-plan-${Date.now()}`,
        role: 'assistant',
        isSample: false,
        timestamp,
        plan,
        model: response?.meta?.model || 'sarvam-105b',
      },
    ]);
    setSelectedSavedPlanId(plan._id || '');
    setSavedPlans((previous) => [plan, ...previous.filter((item) => item._id !== plan._id)]);
    onPlanSaved?.({ ...response, plan });
  };

  const handleSubmit = async () => {
    const trimmedGoal = draft.trim();
    if (!trimmedGoal || isGenerating) return;
    const detectedLanguageCode =
      draftLanguageCode ||
      detectLanguageCode(trimmedGoal) ||
      pendingClarification?.languageCode ||
      pendingPlanLength?.languageCode;
    if (!detectedLanguageCode) {
      setRequiresLanguageChoice(true);
      return;
    }
    setRequiresLanguageChoice(false);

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
    setDraftLanguageCode(null);
    setIsGenerating(true);
    if (voice.status === 'ready') {
      voice.resetVoiceState();
    }

    let submittedGoal = trimmedGoal;
    let submittedLanguageCode = detectedLanguageCode;

    try {
      let requestGoal = trimmedGoal;
      let requestLanguageCode = detectedLanguageCode;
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
          requestLanguageCode = pendingClarification.languageCode || requestLanguageCode;
          requestDeadline = pendingClarification.deadline || requestDeadline;
          requestDaily = pendingClarification.extractedMinutes;
          setPendingClarification(null);
        } else if (answeredTotal && !answeredDaily) {
          requestGoal = pendingClarification.goal;
          requestLanguageCode = pendingClarification.languageCode || requestLanguageCode;
          requestDeadline = pendingClarification.deadline || requestDeadline;
          requestTotal = pendingClarification.extractedMinutes;
          setPendingClarification(null);
        }
      }

      if (pendingPlanLength) {
        const continuedGoal = buildPlanLengthFollowUpGoal(pendingPlanLength.goal, trimmedGoal);
        if (continuedGoal) {
          requestGoal = continuedGoal;
          requestLanguageCode = pendingPlanLength.languageCode || requestLanguageCode;
        } else {
          setPendingPlanLength(null);
        }
      }

      submittedGoal = requestGoal;
      submittedLanguageCode = requestLanguageCode;

      if (requestDaily === undefined && requestTotal === undefined && availableTime.trim()) {
        if (timeScope === 'total') {
          requestTotal = availableTime.trim();
        } else {
          requestDaily = availableTime.trim();
        }
      }

      const response = await generateAgentPlan({
        goal: requestGoal,
        languageCode: requestLanguageCode,
        deadline: requestDeadline,
        dailyAvailableMinutes: requestDaily,
        totalAvailableMinutes: requestTotal,
      });

      if (response?.needsClarification && response?.clarificationQuestion) {
        setPendingClarification({
          goal: response.context?.goal || requestGoal,
          languageCode: response.context?.languageCode || requestLanguageCode,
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

      if (response?.supported === false && typeof response.message === 'string') {
        setPendingClarification(null);
        setPendingPlanLength(null);
        setMessages((prev) => [
          ...prev,
          {
            id: `intent-${Date.now()}`,
            role: 'assistant',
            isSample: false,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            content: response.message,
          },
        ]);
        return;
      }

      const plan = associatePlanLanguage(response?.plan);
      if (!plan || !Array.isArray(plan.tasks)) {
        throw new Error('Received an unexpected plan format from the server.');
      }

      setPendingClarification(null);
      setPendingPlanLength(null);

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
      setSelectedSavedPlanId(plan._id || '');
      setSavedPlans((previous) => [plan, ...previous.filter((item) => item._id !== plan._id)]);
      onPlanSaved?.({ ...response, plan });
    } catch (error) {
      if (error?.code === 'INVALID_PLAN_LENGTH') {
        setPendingPlanLength({
          goal: submittedGoal,
          languageCode: submittedLanguageCode,
        });
      }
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
            error?.status === 500 || /^Request failed \(500\b/.test(error?.message || '')
              ? 'Momentum could not create your plan right now. Please try again in a moment.'
              : error?.message ||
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
          onClick={handleCloseAgent}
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
            onClick={handleCloseAgent}
            aria-label="Close Momentum AI panel"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-mint-soft hover:text-ink xl:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Agent conversation mode"
          className="flex shrink-0 gap-1 border-b border-border-subtle bg-surface px-3 pt-2"
        >
          {[
            { id: 'text', label: 'Text Chat' },
            { id: 'voice', label: 'Live Voice' },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={agentMode === mode.id}
              onClick={() => handleSelectAgentMode(mode.id)}
              className={`rounded-t-lg border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                agentMode === mode.id
                  ? 'border-primary text-primary-deep'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <section
          className="shrink-0 border-b border-border-subtle bg-surface-subtle/40 px-3 py-2 sm:px-4"
          aria-label="Saved AI plans"
        >
          <div className="flex h-7 items-center justify-between gap-3">
            <h3 className="text-xs font-bold text-ink">Saved plans</h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsDocumentFlowOpen(true)}
                className="shrink-0 text-[10px] font-semibold text-primary-deep hover:underline"
              >
                Create plan from notes
              </button>
              <button
                type="button"
                onClick={loadSavedPlans}
                disabled={isLoadingPlans || Boolean(deletingPlanId)}
                className="shrink-0 text-[10px] font-semibold text-primary-deep disabled:opacity-50"
              >
                {isLoadingPlans ? 'Loading…' : 'Refresh'}
              </button>
            </div>
          </div>
          {plansError ? (
            <p className="truncate pb-1 text-[11px] text-[#a13b24]" role="alert" title={plansError}>
              {plansError}
            </p>
          ) : savedPlans.length > 0 ? (
            <div className="scroll-region flex gap-2 overflow-x-auto pb-1">
              {savedPlans.slice(0, 8).map((plan) => (
                <div
                  key={plan._id}
                  className={`flex min-w-[174px] max-w-[225px] items-center gap-1 rounded-lg border bg-surface pl-2.5 pr-1 transition-colors ${
                    selectedSavedPlanId === plan._id
                      ? 'border-primary/60'
                      : 'border-border-subtle hover:border-primary'
                  }`}
                >
                  <button
                    type="button"
                    disabled={openingPlanId === plan._id || deletingPlanId === plan._id}
                    onClick={() => handleOpenSavedPlan(plan._id)}
                    aria-current={selectedSavedPlanId === plan._id ? 'true' : undefined}
                    className="min-w-0 flex-1 py-1.5 text-left disabled:opacity-60"
                  >
                    <span className="block truncate text-[11px] font-semibold text-ink">
                      {plan.planTitle}
                    </span>
                    <span className="block text-[10px] leading-tight text-ink-muted">
                      {openingPlanId === plan._id
                        ? 'Opening…'
                        : new Date(plan.generatedAt).toLocaleDateString()}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedPlan(plan)}
                    disabled={Boolean(deletingPlanId) || openingPlanId === plan._id}
                    aria-label={
                      deletingPlanId === plan._id
                        ? `Deleting ${plan.planTitle}`
                        : `Delete saved plan ${plan.planTitle}`
                    }
                    title={deletingPlanId === plan._id ? 'Deleting plan…' : 'Delete saved plan'}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-peach-soft hover:text-[#b8442a] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-50"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="pb-1 text-[11px] text-ink-secondary">
              {isLoadingPlans ? 'Loading saved plans…' : 'Your generated plans will be saved here.'}
            </p>
          )}
          {plansNotice && !plansError && (
            <p className="truncate pt-0.5 text-[10px] text-primary-deep" role="status">
              {plansNotice}
            </p>
          )}
        </section>

        {agentMode === 'text' && (
          <>
        {/* Conversation history uses the remaining panel height and scrolls independently. */}
        <div
          ref={scrollContainerRef}
          onScroll={handleMessagesScroll}
          className="scroll-region min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5"
        >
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
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
            onChange={handleDraftChange}
            onSubmit={handleSubmit}
            voice={voice}
            isLoading={isGenerating}
            inputRef={inputRef}
          />
          {requiresLanguageChoice && (
            <div className="flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="Choose response language">
              <span className="text-ink-secondary">Choose the response language:</span>
              <button
                type="button"
                onClick={() => { setDraftLanguageCode('en-IN'); setRequiresLanguageChoice(false); }}
                className="rounded-lg border border-border-subtle px-2.5 py-1 font-semibold text-ink transition-colors hover:bg-canvas"
              >
                English
              </button>
              <button
                type="button"
                onClick={() => { setDraftLanguageCode('kn-IN'); setRequiresLanguageChoice(false); }}
                className="rounded-lg border border-border-subtle px-2.5 py-1 font-semibold text-ink transition-colors hover:bg-canvas"
              >
                ಕನ್ನಡ
              </button>
            </div>
          )}
        </div>
          </>
        )}
        {agentMode === 'voice' && <LiveVoicePanel />}
      </aside>
      {isDocumentFlowOpen && (
        <DocumentPlanDialog
          onClose={() => setIsDocumentFlowOpen(false)}
          onPlanCreated={handleDocumentPlanCreated}
        />
      )}
    </>
  );
}
