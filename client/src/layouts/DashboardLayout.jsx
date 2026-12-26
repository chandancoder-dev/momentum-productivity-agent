import { useState } from 'react';
import { AgentPanel } from '../features/agent/components/AgentPanel.jsx';
import { AppHeader } from './AppHeader.jsx';
import { AppSidebar } from './AppSidebar.jsx';

export function DashboardLayout({
  activeNav,
  onSelectNav,
  focusMessage,
  backendHealth,
  agentFocusTrigger,
  onPlanSaved,
  onPlanDeleted,
  children,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAgentOpen, setIsAgentOpen] = useState(false);

  const handleOpenAgent = () => {
    setIsAgentOpen(true);
  };

  return (
    <div className="flex min-h-dvh w-full bg-canvas text-ink lg:h-dvh lg:overflow-hidden">
      <AppSidebar
        activeNav={activeNav}
        onSelectNav={(navId) => {
          if (navId === 'agent') {
            setIsAgentOpen(true);
          }
          onSelectNav(navId);
        }}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:overflow-hidden">
        <AppHeader
          focusMessage={focusMessage}
          backendHealth={backendHealth}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenAgent={handleOpenAgent}
        />

        <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 py-4 sm:px-6 xl:flex-row xl:overflow-hidden">
          <main className="scroll-region min-h-0 min-w-0 flex-1 overflow-y-auto pb-4 pr-1">
            {children}
          </main>

          <AgentPanel
            isOpen={isAgentOpen}
            onClose={() => setIsAgentOpen(false)}
            focusTrigger={agentFocusTrigger}
            onPlanSaved={onPlanSaved}
            onPlanDeleted={onPlanDeleted}
          />
        </div>
      </div>
    </div>
  );
}
