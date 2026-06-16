import { NavLink } from 'react-router-dom';
import Icon from '../shared/Icon';
import { NAV_ITEMS } from '../../config/navigation';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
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
          'fixed top-14 left-0 bottom-0 z-20 w-64 bg-white border-r border-gray-200',
          'flex flex-col overflow-hidden transition-transform duration-300 ease-in-out',
          open ? 'translate-x-0 shadow-xl' : '-translate-x-full',
        ].join(' ')}
        aria-hidden={!open}
      >
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                ].join(' ')
              }
            >
              <Icon name={item.icon} className="w-5 h-5 flex-shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <p className="text-xs text-gray-500 text-center">Match myTalent · v0.1</p>
        </div>
      </aside>
    </>
  );
}
