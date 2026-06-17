import { useLocation } from 'react-router-dom';
import Icon from '../shared/Icon';
import { NAV_ITEMS } from '../../config/navigation';
import type { User } from '../../types';

interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenUserModal: () => void;
  user: User | null;
}

export default function Header({ sidebarOpen, onToggleSidebar, onOpenUserModal, user }: HeaderProps) {
  const location = useLocation();
  // Derive two-letter initials: first letter of each word in name, or fallback to email
  const initials = user?.name
    ? user.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
    : (user?.email?.split('@')[0].slice(0, 2) ?? 'U').toUpperCase();

  // Find the active page label from the shared nav config
  const currentPage = NAV_ITEMS.find(item =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to)
  )?.label ?? '';

  return (
    <header className="fixed top-0 inset-x-0 z-30 h-14 bg-white/90 backdrop-blur-sm border-b border-gray-200 flex items-center px-4 gap-3 shadow-sm">
      {/* Hamburger toggle */}
      <button
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={sidebarOpen}
        aria-controls="app-sidebar"
        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <Icon name="menu" className="w-5 h-5" />
      </button>

      {/* Logo + app title + active page breadcrumb */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
          <Icon name="users" className="w-4 h-4 text-white" strokeWidth={2.5} />
        </div>
        <span className="font-bold text-lg leading-tight truncate">
          <span className="text-blue-600">Match</span>
          <span className="text-gray-800"> myTalent</span>
        </span>
        {currentPage && (
          <>
            <span className="hidden sm:block text-gray-300 select-none" aria-hidden="true">/</span>
            <span className="hidden sm:block text-sm font-medium text-gray-600 truncate">
              {currentPage}
            </span>
          </>
        )}
      </div>

      {/* User button */}
      <button
        onClick={onOpenUserModal}
        aria-label={`Cuenta de ${user?.email ?? 'usuario'}`}
        aria-haspopup="dialog"
        className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 flex-shrink-0"
      >
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-semibold select-none">
          {initials}
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-xs font-medium text-gray-700 leading-tight max-w-[12rem] truncate">
            {user?.name ?? user?.email ?? ''}
          </p>
          <p className="text-xs text-gray-500 leading-tight capitalize">
            {user?.role?.replace('_', ' ') ?? ''}
          </p>
        </div>
        <Icon name="chevron-down" className="w-4 h-4 text-gray-400 hidden sm:block" />
      </button>
    </header>
  );
}
