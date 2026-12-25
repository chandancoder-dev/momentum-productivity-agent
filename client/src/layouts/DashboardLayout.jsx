import { useState } from 'react';
import { AgentPanel } from '../features/agent/components/AgentPanel.jsx';
import { AppHeader } from './AppHeader.jsx';
import { AppSidebar } from './AppSidebar.jsx';

export function DashboardLayout({
  activeNav,
  onSelectNav,
  focusMessage,
  backendHealth,
  children,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAgentOpen, setIsAgentOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink lg:h-screen lg:overflow-hidden">
      <AppSidebar
        activeNav={activeNav}
        onSelectNav={onSelectNav}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:overflow-hidden">
        <AppHeader
          focusMessage={focusMessage}
          backendHealth={backendHealth}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenAgent={() => setIsAgentOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>

      <AgentPanel isOpen={isAgentOpen} onClose={() => setIsAgentOpen(false)} />
    </div>
  );
}
