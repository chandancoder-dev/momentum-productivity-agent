import { AlertCircleIcon, InfoIcon, MomentumLogoMark } from '../../../components/Icons.jsx';
import { AgentPlanCard } from './AgentPlanCard.jsx';

export function AgentMessage({ message }) {
  if (message.role === 'system') {
    const isError = message.tone === 'error';
    return (
      <div
        role={isError ? 'alert' : 'status'}
        className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${
          isError
            ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            : 'border-border-subtle bg-surface-elevated/60 text-ink-secondary'
        }`}
      >
        {isError ? (
          <AlertCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
        ) : (
          <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
        )}
        <p>{message.content}</p>
      </div>
    );
  }

  const isUser = message.role === 'user';

  return (
    <div className={`flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
      <div className="flex items-center gap-1.5 px-1 text-[11px] text-ink-muted">
        {!isUser && <MomentumLogoMark className="h-4 w-4" />}
        <span className="font-medium text-ink-secondary">
          {isUser ? 'You' : 'Momentum Agent'}
        </span>
        {message.isSample ? (
          <span className="rounded border border-border-subtle bg-surface-elevated px-1.5 py-0 text-[10px] font-medium uppercase tracking-wide text-ink-muted">
            Sample
          </span>
        ) : (
          <span>· {message.timestamp}</span>
        )}
      </div>

      {message.plan ? (
        <AgentPlanCard plan={message.plan} model={message.model} />
      ) : (
        <div
          className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
            isUser
              ? 'bg-accent text-white'
              : message.isSample
                ? 'border border-dashed border-border-strong bg-surface/80 text-ink-secondary'
                : 'border border-border-subtle bg-surface text-ink'
          }`}
        >
          {message.content}
        </div>
      )}
    </div>
  );
}
