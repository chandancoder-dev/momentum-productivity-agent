import { ConnectionStatus } from '../components/ConnectionStatus.jsx';
import { MenuIcon, SparklesIcon } from '../components/Icons.jsx';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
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
    <header className="border-b border-border-subtle bg-canvas/90 px-4 py-4 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-border-strong hover:text-ink lg:hidden"
          >
            <MenuIcon className="h-4 w-4" />
          </button>

          <div>
            <p className="text-xs font-medium text-ink-muted">{getFormattedDate()}</p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {getGreeting()}, let&apos;s build momentum
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">{focusMessage}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ConnectionStatus
            status={backendHealth.status}
            errorMessage={backendHealth.errorMessage}
            onRetry={backendHealth.retry}
          />

          <button
            type="button"
            onClick={onOpenAgent}
            aria-label="Open Momentum Agent panel"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent/60 hover:bg-surface-elevated xl:hidden"
          >
            <SparklesIcon className="h-3.5 w-3.5 text-accent" />
            <span>Agent</span>
          </button>
        </div>
      </div>
    </header>
  );
}
