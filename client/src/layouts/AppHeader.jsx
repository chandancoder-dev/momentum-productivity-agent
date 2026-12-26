import { ConnectionStatus } from '../components/ConnectionStatus.jsx';
import { BellIcon, CalendarIcon, MenuIcon, SparklesIcon } from '../components/Icons.jsx';

function getFormattedShortDate() {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AppHeader({
  focusMessage,
  backendHealth,
  onOpenSidebar,
  onOpenAgent,
}) {
  return (
    <header className="shrink-0 border-b border-border-subtle bg-canvas px-4 py-3.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink lg:hidden"
          >
            <MenuIcon className="h-4 w-4" />
          </button>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-[22px]">
              Welcome back, <span className="text-primary">Chandan</span>{' '}
              <span aria-hidden="true">👋</span>
            </h1>
            <p className="text-xs font-medium text-ink-secondary">
              {focusMessage || 'Plan · Focus · Execute · Grow'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:block">
            <ConnectionStatus
              status={backendHealth.status}
              errorMessage={backendHealth.errorMessage}
              onRetry={backendHealth.retry}
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow-2xs">
            <CalendarIcon className="h-3.5 w-3.5 text-ink-secondary" />
            <span>{getFormattedShortDate()}</span>
          </div>

          <button
            type="button"
            aria-label="Notifications"
            title="Notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <BellIcon className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-coral" />
          </button>

          <div
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white sm:flex"
            title="Chandan"
          >
            CK
          </div>

          <button
            type="button"
            onClick={onOpenAgent}
            aria-label="Open Momentum AI panel"
            className="inline-flex items-center gap-1.5 rounded-xl bg-mint-soft px-3 py-1.5 text-xs font-semibold text-primary-deep transition-colors hover:bg-primary hover:text-white xl:hidden"
          >
            <SparklesIcon className="h-3.5 w-3.5" />
            <span>AI</span>
          </button>
        </div>
      </div>
    </header>
  );
}
