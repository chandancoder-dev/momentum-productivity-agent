import { RefreshIcon } from './Icons.jsx';

const STATUS_META = {
  checking: {
    label: 'Checking connection',
    dotClass: 'bg-amber-400 animate-pulse',
    containerClass: 'border-amber-500/25 bg-amber-500/10 text-amber-200',
  },
  connected: {
    label: 'Backend connected',
    dotClass: 'bg-emerald-400',
    containerClass: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200',
  },
  unavailable: {
    label: 'Backend unavailable',
    dotClass: 'bg-rose-400',
    containerClass: 'border-rose-500/25 bg-rose-500/10 text-rose-200',
  },
};

export function ConnectionStatus({ status, errorMessage, onRetry }) {
  const meta = STATUS_META[status] || STATUS_META.checking;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${meta.containerClass}`}
      title={errorMessage || meta.label}
      role="status"
      aria-live="polite"
    >
      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
      {status === 'unavailable' && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ml-0.5 rounded-full p-0.5 text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors"
          aria-label="Retry backend connection"
          title="Retry connection"
        >
          <RefreshIcon className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
