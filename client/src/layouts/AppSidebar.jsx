import { CloseIcon, MomentumLogoMark, NavIcon, ZapIcon } from '../components/Icons.jsx';
import { SidebarHillsIllustration } from '../components/Illustrations.jsx';
import { NAV_ITEMS } from '../features/workspace/data/demoData.js';

export function AppSidebar({ activeNav, onSelectNav, isOpen, onClose }) {
  return (
    <>
      {/* Backdrop on mobile / tablet */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-60 min-h-0 flex-col border-r border-border-subtle bg-surface transition-transform duration-200 lg:static lg:z-auto lg:h-full lg:w-[232px] lg:shrink-0 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex shrink-0 items-center justify-between px-5 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <MomentumLogoMark className="h-7 w-8 shrink-0" />
            <div>
              <div className="text-[17px] font-bold leading-tight tracking-tight text-ink">
                Momentum
              </div>
              <div className="text-[10px] leading-tight text-ink-secondary">
                Your Personal Productivity Agent
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink lg:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="scroll-region min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-2">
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
                className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-mint-soft text-primary-deep font-semibold'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute inset-y-2.5 -left-1.5 w-1 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                )}
                <NavIcon
                  name={item.icon}
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-primary-deep' : 'text-ink-secondary'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom hills illustration & motivation card */}
        <div className="relative mt-auto shrink-0 overflow-hidden pt-2">
          <SidebarHillsIllustration className="block h-28 w-full" />
          <div className="bg-surface px-3 pb-3 pt-2.5">
            <div className="flex items-center gap-2.5 rounded-xl border border-peach-soft bg-peach-soft/80 px-3 py-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface text-amber-warm shadow-xs">
                <ZapIcon className="h-4 w-4 fill-amber-warm" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">Stay Consistent</p>
                <p className="text-[10px] text-ink-secondary">Small steps. Big results.</p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-border-subtle bg-canvas px-2.5 py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">
                CK
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink">Chandan</p>
                <p className="truncate text-[10px] text-ink-muted">Workspace preview</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
