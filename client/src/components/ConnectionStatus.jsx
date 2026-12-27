import { RefreshIcon } from './Icons.jsx';

const STATUS_META = {
  checking: {
    label: 'Checking connection',
    dotClass: 'bg-amber-warm animate-pulse',
    containerClass: 'border-border-subtle bg-surface text-ink-secondary',
  },
  connected: {
    label: 'API + database connected',
    dotClass: 'bg-primary',
    containerClass: 'border-mint-soft bg-mint-pale text-primary-deep',
  },
  'database-disconnected': {
    label: 'API connected · database offline',
    dotClass: 'bg-amber-warm',
    containerClass: 'border-amber-warm/30 bg-amber-warm/10 text-ink-secondary',
  },
  unavailable: {
    label: 'API offline',
    dotClass: 'bg-coral',
    containerClass: 'border-coral/30 bg-peach-soft text-[#b8442a]',
  },
};

export function ConnectionStatus({ status, errorMessage, onRetry }) {
  const meta = STATUS_META[status] || STATUS_META.checking;

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${meta.containerClass}`}
      title={errorMessage || meta.label}
      role="status"
      aria-live="polite"
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
      {(status === 'unavailable' || status === 'database-disconnected') && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-coral/15"
          aria-label="Retry API and database connection"
          title="Retry connection"
        >
          <RefreshIcon className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
