/**
 * Centralized navigation config shared between Sidebar and Header.
 * Add or reorder items here to update the entire app navigation.
 */
export const NAV_ITEMS = [
  { to: '/',           end: true,  label: 'Dashboard', icon: 'home'      },
  { to: '/talent',     end: false, label: 'Talento',   icon: 'users'     },
  { to: '/positions',  end: false, label: 'Posiciones',icon: 'briefcase' },
  { to: '/ai-journey', end: false, label: 'AI Journey',icon: 'lightbulb' },
] as const;

export type NavIcon = typeof NAV_ITEMS[number]['icon'];
