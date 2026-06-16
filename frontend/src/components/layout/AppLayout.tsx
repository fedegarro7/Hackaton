import { useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import UserModal from './UserModal';
import ChatWidget from '../chat/ChatWidget';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useEscapeKey } from '../../hooks/useEscapeKey';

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
    <div className="min-h-screen bg-gray-50">
      <Header
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
        onOpenUserModal={() => setUserModalOpen(true)}
        user={user}
      />

      <Sidebar open={sidebarOpen} onClose={closeSidebar} />

      {/* Main content — offset by header height; keyed by route for fade-in transition */}
      <main id="main-content" className="pt-14" tabIndex={-1}>
        <div key={location.pathname} className="animate-fadeIn">
          {children}
        </div>
      </main>

      <UserModal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        user={user}
      />

      <ChatWidget />
    </div>
  );
}
