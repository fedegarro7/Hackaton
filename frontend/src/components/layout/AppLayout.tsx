import { useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Sparkles } from 'lucide-react';
import Sidebar from './Sidebar';
import UserModal from './UserModal';
import ChatWidget from '../chat/ChatWidget';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { DemoProvider, useDemo } from '../demo/DemoContext';
import DemoPlayer from '../demo/DemoPlayer';

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const user = useCurrentUser();
  const location = useLocation();

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  // Close sidebar with Escape key
  useEscapeKey(sidebarOpen, closeSidebar);

  return (
    <div className="min-h-screen bg-gray-50 lg:pl-56">
      <Sidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        user={user}
        onOpenUserModal={() => setUserModalOpen(true)}
      />

      {/* Mobile top bar (hidden on desktop where the sidebar is always visible) */}
      <header className="lg:hidden sticky top-0 z-20 h-14 bg-white/90 backdrop-blur-sm border-b border-gray-200 flex items-center px-4 gap-3 shadow-sm">
        <button
          onClick={() => setSidebarOpen(prev => !prev)}
          aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#6D5AE6' }}>
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-gray-900">
            Match myTalent
          </span>
        </div>
      </header>

      {/* Main content — keyed by route for fade-in transition */}
      <main id="main-content" className="min-h-screen flex flex-col" tabIndex={-1}>
        <div key={location.pathname} className="animate-fadeIn flex-1 flex flex-col">
          {children}
        </div>
      </main>

      <UserModal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        user={user}
      />

      <ChatWidget />
      <DemoPlayerPortal />
    </div>
  );
}

function DemoPlayerPortal() {
  const { demoActive, stopDemo } = useDemo();
  if (!demoActive) return null;
  return <DemoPlayer onStop={stopDemo} />;
}

export function AppLayoutWithDemo({ children }: AppLayoutProps) {
  return (
    <DemoProvider>
      <AppLayout>{children}</AppLayout>
    </DemoProvider>
  );
}
