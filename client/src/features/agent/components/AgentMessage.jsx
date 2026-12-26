import { AlertCircleIcon, InfoIcon, MomentumLogoMark } from '../../../components/Icons.jsx';
import { AgentPlanCard } from './AgentPlanCard.jsx';

export function AgentMessage({ message }) {
  if (message.role === 'system') {
    const isError = message.tone === 'error';
    return (
      <div
        role={isError ? 'alert' : 'status'}
        className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
          isError
            ? 'border-coral/30 bg-peach-soft text-[#a13b24]'
            : 'border-border-subtle bg-surface-subtle text-ink-secondary'
        }`}
      >
        {isError ? (
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
        ) : (
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        )}
        <p>{message.content}</p>
      </div>
    );
  }

  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-2.5">
        <div className="max-w-[82%] rounded-2xl rounded-tr-md bg-mint-soft px-4 py-2.5 text-sm font-medium leading-relaxed text-ink">
          {message.content}
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">
          CK
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint-pale ring-1 ring-mint-soft">
        <MomentumLogoMark className="h-4 w-5" />
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-2 text-[11px] text-ink-muted">
          <span className="font-semibold text-ink">Momentum AI</span>
          <span>{message.timestamp}</span>
        </div>

        {message.plan ? (
          <AgentPlanCard plan={message.plan} model={message.model} />
        ) : (
          <div className="inline-block max-w-[95%] rounded-2xl rounded-tl-md border border-border-subtle bg-canvas px-4 py-2.5 text-sm leading-relaxed text-ink">
            {message.content}
          </div>
        )}
      </div>
    </div>
  );
}
