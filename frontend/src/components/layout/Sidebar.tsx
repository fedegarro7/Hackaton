import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Briefcase, Sparkles, LogOut } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { clearToken, clearUser } from '../../services/api';
import type { User } from '../../types';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onOpenUserModal: () => void;
}

const NAV: { to: string; end: boolean; label: string; Icon: LucideIcon }[] = [
  { to: '/',           end: true,  label: 'Dashboard',  Icon: LayoutDashboard },
  { to: '/talent',     end: false, label: 'Talento',    Icon: Users },
  { to: '/positions',  end: false, label: 'Posiciones', Icon: Briefcase },
  { to: '/ai-journey', end: false, label: 'AI Journey', Icon: Sparkles },
];

export default function Sidebar({ open, onClose, user, onOpenUserModal }: SidebarProps) {
  const navigate = useNavigate();
  const initials = user?.name
    ? user.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
    : (user?.email?.split('@')[0].slice(0, 2) ?? 'U').toUpperCase();

  function handleLogout() {
    clearToken();
    clearUser();
    navigate('/login');
  }

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        id="app-sidebar"
        role="navigation"
        aria-label="Navegación principal"
        className={[
          'fixed top-0 left-0 bottom-0 z-30 w-56 flex flex-col',
          'transition-transform duration-300 ease-in-out',
          open ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
          'lg:translate-x-0',
        ].join(' ')}
        style={{ backgroundColor: '#16133a' }}
      >
        {/* Logo */}
        <div className="px-5 py-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: '#6D5AE6' }}
            >
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="text-white font-semibold text-[15px] tracking-tight">
              Match myTalent
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV.map(({ to, end, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                [
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                  isActive
                    ? 'text-white'
                    : 'text-white/45 hover:text-white/75 hover:bg-white/5',
                ].join(' ')
              }
              style={({ isActive }) =>
                isActive ? { backgroundColor: 'rgba(109,90,230,0.28)' } : {}
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={17} className={isActive ? 'text-violet-300' : ''} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User + Logout */}
        <div className="px-3 py-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          <button
            onClick={onOpenUserModal}
            className="w-full flex items-center gap-2.5 px-2 mb-3 rounded-lg hover:bg-white/5 py-1.5 transition-colors text-left"
            aria-haspopup="dialog"
          >
            <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white/90 truncate">
                {user?.name ?? user?.email ?? 'Usuario'}
              </p>
              <p className="text-xs text-white/40 truncate capitalize">
                {user?.role?.replace('_', ' ') ?? ''}
              </p>
            </div>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-white/40 hover:text-white/70 hover:bg-white/5 transition-all"
          >
            <LogOut size={14} />
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}
