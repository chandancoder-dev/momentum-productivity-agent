import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AgentState,
  BrowserAudioInterface,
  ConversationAgent,
} from '@sarvam/voice-agents-sdk/browser';
import { API_BASE_URL, getVoiceAgentConfig } from '../../../services/api.js';
import {
  buildVoiceAgentInteractionConfig,
  getVoiceAgentErrorMessage,
  VOICE_AGENT_LANGUAGES,
} from '../../../utils/voiceAgentSession.js';
import { guardVoiceAgentSdkLogs } from '../../../utils/voiceAgentSdkLogs.js';
import { LoaderIcon, MicIcon, StopIcon } from '../../../components/Icons.jsx';

const LIVE_STATES = new Set([
  AgentState.CONNECTED,
  AgentState.LISTENING,
  AgentState.SPEAKING,
]);

const STATUS_LABELS = {
  [AgentState.IDLE]: 'Ready to connect',
  [AgentState.CONNECTING]: 'Connecting to Sarvam…',
  [AgentState.CONNECTED]: 'Connected',
  [AgentState.LISTENING]: 'Listening',
  [AgentState.SPEAKING]: 'Momentum is speaking',
  [AgentState.ERROR]: 'Connection interrupted',
};

function createSessionIdentifier() {
  const identifier = globalThis.crypto?.randomUUID?.();
  if (!identifier) {
    throw new Error('Secure browser session IDs are unavailable. Open Momentum over HTTPS and try again.');
  }
  return `momentum-${identifier}`;
}

export function LiveVoicePanel() {
  const [agentConfig, setAgentConfig] = useState(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [configError, setConfigError] = useState('');
  const [agentState, setAgentState] = useState(AgentState.IDLE);
  const [messages, setMessages] = useState([]);
  const [languageName, setLanguageName] = useState('English');
  const [errorMessage, setErrorMessage] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  const agentRef = useRef(null);
  const startingRef = useRef(false);
  const stopRequestedRef = useRef(false);
  const mountedRef = useRef(false);
  const logGuardRef = useRef(null);
  const configRequestRef = useRef(0);
  const sessionGenerationRef = useRef(0);

  const releaseLogGuard = useCallback(() => {
    logGuardRef.current?.();
    logGuardRef.current = null;
  }, []);

  const loadConfig = useCallback(async () => {
    const requestId = ++configRequestRef.current;
    setIsLoadingConfig(true);
    setConfigError('');
    try {
      const config = await getVoiceAgentConfig();
      if (requestId === configRequestRef.current) setAgentConfig(config);
    } catch (error) {
      if (requestId === configRequestRef.current) {
        setConfigError(error?.message || 'Could not load Voice Agents configuration.');
      }
    } finally {
      if (requestId === configRequestRef.current) setIsLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadConfig();
    return () => {
      mountedRef.current = false;
      configRequestRef.current += 1;
      sessionGenerationRef.current += 1;
      const agent = agentRef.current;
      agentRef.current = null;
      stopRequestedRef.current = true;
      if (agent) {
        void agent.stop()
          .catch(() => {
            console.error('Could not cleanly stop the Sarvam voice session.');
          })
          .finally(releaseLogGuard);
      } else {
        releaseLogGuard();
      }
    };
  }, [loadConfig, releaseLogGuard]);

  const stopConversation = useCallback(async () => {
    sessionGenerationRef.current += 1;
    const agent = agentRef.current;
    agentRef.current = null;
    stopRequestedRef.current = true;
    setHasSession(false);
    setIsMuted(false);

    if (!agent) {
      setAgentState(AgentState.IDLE);
      releaseLogGuard();
      return;
    }

    try {
      await agent.stop();
      setAgentState(AgentState.IDLE);
    } catch (error) {
      setAgentState(AgentState.ERROR);
      setErrorMessage(getVoiceAgentErrorMessage(error));
    } finally {
      releaseLogGuard();
    }
  }, [releaseLogGuard]);

  const startConversation = useCallback(async () => {
    if (startingRef.current) return;
    if (agentRef.current) await stopConversation();

    const sessionGeneration = ++sessionGenerationRef.current;
    startingRef.current = true;
    stopRequestedRef.current = false;
    setErrorMessage('');
    setAgentState(AgentState.CONNECTING);
    setMessages([]);

    let sessionAgent;
    try {
      const interactionConfig = buildVoiceAgentInteractionConfig(
        agentConfig,
        languageName,
        createSessionIdentifier(),
      );
      const audioInterface = new BrowserAudioInterface(16000);
      sessionAgent = new ConversationAgent({
        apiKey: '',
        baseUrl: `${API_BASE_URL}/api/agent/voice/`,
        config: interactionConfig,
        audioInterface,
        stateCallback: (nextState) => {
          if (!mountedRef.current) return;
          setAgentState(nextState);
          if (nextState === AgentState.ERROR) {
            setErrorMessage('The voice connection was interrupted. End the session and retry.');
          }
        },
        transcriptCallback: async (transcript) => {
          if (!mountedRef.current || typeof transcript?.content !== 'string') return;
          const role = transcript.role === 'user' ? 'user' : 'assistant';
          setMessages((current) => [
            ...current.slice(-99),
            { id: `${Date.now()}-${current.length}`, role, content: transcript.content },
          ]);
        },
        endCallback: async () => {
          const endedRemotely = agentRef.current === sessionAgent;
          if (endedRemotely) agentRef.current = null;
          if (mountedRef.current) {
            setHasSession(false);
            setIsMuted(false);
            setAgentState(AgentState.IDLE);
          }
          releaseLogGuard();
          if (endedRemotely && !stopRequestedRef.current) {
            stopRequestedRef.current = true;
            try {
              await sessionAgent.stop();
            } catch {
              if (mountedRef.current) {
                setErrorMessage('The session ended, but audio cleanup did not complete. Reload before reconnecting.');
              }
            }
          }
        },
      });

      agentRef.current = sessionAgent;
      setHasSession(true);
      logGuardRef.current = guardVoiceAgentSdkLogs();
      await sessionAgent.start();
      if (
        !mountedRef.current ||
        sessionGenerationRef.current !== sessionGeneration ||
        agentRef.current !== sessionAgent
      ) {
        await sessionAgent.stop();
        return;
      }
      const connected = await sessionAgent.waitForConnect(10);
      if (
        !mountedRef.current ||
        sessionGenerationRef.current !== sessionGeneration ||
        agentRef.current !== sessionAgent
      ) {
        await sessionAgent.stop();
        return;
      }
      if (!connected) {
        throw new Error('The live voice connection timed out.');
      }
    } catch (error) {
      const agent = agentRef.current;
      agentRef.current = null;
      let cleanupFailed = false;
      if (agent) {
        stopRequestedRef.current = true;
        try {
          await agent.stop();
        } catch {
          cleanupFailed = true;
        }
      }
      releaseLogGuard();
      if (mountedRef.current) {
        setHasSession(false);
        setIsMuted(false);
        setAgentState(AgentState.ERROR);
        setErrorMessage(
          cleanupFailed
            ? `${getVoiceAgentErrorMessage(error)} Audio cleanup failed; reload the page before retrying.`
            : getVoiceAgentErrorMessage(error),
        );
      }
    } finally {
      startingRef.current = false;
    }
  }, [agentConfig, languageName, releaseLogGuard, stopConversation]);

  const toggleMute = () => {
    const agent = agentRef.current;
    if (!agent || !LIVE_STATES.has(agentState)) return;
    try {
      if (agent.isMuted()) {
        agent.unmute();
        setIsMuted(false);
      } else {
        agent.mute();
        setIsMuted(true);
      }
    } catch (error) {
      setErrorMessage(getVoiceAgentErrorMessage(error));
    }
  };

  const isConnected = LIVE_STATES.has(agentState);
  const isConnecting = agentState === AgentState.CONNECTING;

  return (
    <section
      aria-label="Live Voice conversation"
      className="flex min-h-0 flex-1 flex-col bg-canvas/40"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 sm:px-5">
        <div>
          <h3 className="text-sm font-bold text-ink">Live Voice</h3>
          <p className="mt-0.5 text-[11px] text-ink-secondary">
            Real-time speech with Sarvam Voice Agents
          </p>
        </div>
        <label className="flex items-center gap-2 text-[11px] font-semibold text-ink-secondary">
          Starting language
          <select
            value={languageName}
            onChange={(event) => setLanguageName(event.target.value)}
            disabled={hasSession || isLoadingConfig}
            className="max-w-36 rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-xs text-ink disabled:opacity-60"
          >
            {VOICE_AGENT_LANGUAGES.map((language) => (
              <option key={language.value} value={language.value}>{language.label}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="flex shrink-0 items-center gap-2 border-b border-border-subtle px-4 py-2 text-xs text-ink-secondary sm:px-5">
        <span
          className={`h-2 w-2 rounded-full ${
            agentState === AgentState.ERROR
              ? 'bg-coral'
              : isConnected
                ? 'animate-pulse bg-primary'
                : 'bg-ink-muted/50'
          }`}
          aria-hidden="true"
        />
        <span role="status" aria-live="polite">
          {STATUS_LABELS[agentState]}
        </span>
      </p>

      {(configError || errorMessage) && (
        <div className="mx-4 mt-3 rounded-xl border border-coral/30 bg-peach-soft px-3 py-2.5 text-xs leading-relaxed text-[#a13b24] sm:mx-5">
          <p role="alert">{configError || errorMessage}</p>
          {configError && (
            <button
              type="button"
              onClick={loadConfig}
              disabled={isLoadingConfig}
              className="mt-2 font-semibold underline disabled:opacity-50"
            >
              {isLoadingConfig ? 'Checking…' : 'Retry configuration'}
            </button>
          )}
        </div>
      )}

      <div
        role="log"
        aria-live="polite"
        aria-label="Live Voice transcript"
        className="scroll-region min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5"
      >
        {messages.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-pale text-primary-deep">
              <MicIcon className="h-5 w-5" />
            </span>
            <p className="text-sm font-semibold text-ink">Talk through your next goal</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-secondary">
              The agent listens and responds with its own spoken voice. Your browser will ask for microphone access.
            </p>
          </div>
        ) : messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                message.role === 'user'
                  ? 'rounded-tr-md bg-mint-soft text-ink'
                  : 'rounded-tl-md border border-border-subtle bg-surface text-ink'
              }`}
            >
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-muted">
                {message.role === 'user' ? 'You' : 'Momentum AI'}
              </span>
              {message.content}
            </div>
          </div>
        ))}
        {isConnecting && (
          <div className="flex items-center gap-2 text-xs text-ink-secondary" role="status">
            <LoaderIcon className="h-4 w-4 animate-spin text-primary" />
            Establishing a secure live session…
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface px-4 py-3 sm:px-5">
        <p className="max-w-[55%] text-[10px] leading-relaxed text-ink-muted">
          Languages and voice are limited to what is enabled for this agent in Sarvam settings.
        </p>
        <div className="flex items-center gap-2">
          {isConnected && (
            <button
              type="button"
              onClick={toggleMute}
              className="min-h-10 rounded-xl border border-mint-soft bg-mint-pale px-3 py-2 text-xs font-semibold text-primary-deep transition-colors hover:bg-mint-soft"
            >
              {isMuted ? 'Unmute mic' : 'Mute mic'}
            </button>
          )}
          {hasSession && agentState !== AgentState.ERROR ? (
            <button
              type="button"
              onClick={stopConversation}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-coral px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-coral-hover"
            >
              <StopIcon className="h-3.5 w-3.5" />
              End session
            </button>
          ) : (
            <>
              {hasSession && (
                <button
                  type="button"
                  onClick={stopConversation}
                  className="min-h-10 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-ink-secondary"
                >
                  End session
                </button>
              )}
              <button
                type="button"
                onClick={startConversation}
                disabled={!agentConfig || isLoadingConfig || isConnecting}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoadingConfig || isConnecting
                  ? <LoaderIcon className="h-4 w-4 animate-spin" />
                  : <MicIcon className="h-4 w-4" />}
                {agentState === AgentState.ERROR ? 'Retry Live Voice' : 'Start Live Voice'}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
