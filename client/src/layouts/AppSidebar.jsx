import { CloseIcon, MomentumLogoMark, NavIcon } from '../components/Icons.jsx';
import { NAV_ITEMS } from '../features/workspace/data/demoData.js';

export function AppSidebar({ activeNav, onSelectNav, isOpen, onClose }) {
  return (
    <>
      {/* Backdrop on mobile / tablet */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-border-subtle bg-sidebar transition-transform duration-200 lg:static lg:z-auto lg:w-60 lg:shrink-0 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-4">
          <div className="flex items-center gap-2.5">
            <MomentumLogoMark className="h-7 w-7 shrink-0" />
            <div>
              <div className="text-sm font-semibold tracking-tight text-ink leading-tight">
                Momentum
              </div>
              <div className="text-[11px] text-ink-muted leading-tight">
                Productivity Agent
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-elevated hover:text-ink lg:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  onClose();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent/15 text-accent'
                    : 'text-ink-secondary hover:bg-surface-elevated/70 hover:text-ink'
                }`}
              >
                <NavIcon
                  name={item.icon}
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-accent' : 'text-ink-muted'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer info */}
        <div className="border-t border-border-subtle px-4 py-3.5">
          <div className="rounded-lg border border-border-subtle bg-surface/60 px-3 py-2.5">
            <p className="text-[11px] font-medium text-ink-secondary">
              Milestone 2 Workspace
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Stop Procrastinating Track
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
