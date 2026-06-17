import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { clearToken, clearUser } from '../../services/api';
import type { User } from '../../types';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import Icon from '../shared/Icon';

interface UserModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
}

type Tab = 'profile' | 'password';

export default function UserModal({ open, onClose, user }: UserModalProps) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('profile');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const trapRef = useFocusTrap(open);
  useEscapeKey(open, onClose);

  // Reset form state when modal closes
  useEffect(() => {
    if (!open) {
      setTab('profile');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordError('');
      setPasswordSuccess('');
    }
  }, [open]);

  function handleLogout() {
    clearToken();
    clearUser();
    navigate('/login');
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword !== confirmPassword) {
      setPasswordError('Las contraseñas no coinciden.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    setLoading(true);
    try {
      await api.patch('/api/auth/password', { currentPassword, newPassword });
      setPasswordSuccess('Contraseña actualizada correctamente.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setPasswordError('No se pudo actualizar la contraseña. Verificá la contraseña actual.');
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
      aria-describedby="user-modal-description"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal card — focus trap container */}
      <div
        ref={trapRef}
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 id="user-modal-title" className="text-lg font-bold text-gray-800">
            Mi cuenta
          </h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <Icon name="x" className="w-5 h-5" />
          </button>
        </div>

        {/* User info strip */}
        <div
          id="user-modal-description"
          className="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold flex-shrink-0 select-none">
            {user?.name
              ? user.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
              : (user?.email?.split('@')[0].slice(0, 2) ?? 'U').toUpperCase()}
          </div>
          <div className="min-w-0">
            {user?.name && (
              <p className="font-bold text-gray-900 truncate">{user.name}</p>
            )}
            <p className="font-semibold text-gray-600 truncate text-sm">{user?.email ?? ''}</p>
            <p className="text-sm text-blue-600 capitalize">
              {user?.role?.replace('_', ' ') ?? ''}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 px-6" role="tablist">
          {(['profile', 'password'] as Tab[]).map(t => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={[
                'py-3 mr-6 text-sm font-medium border-b-2 transition-colors',
                tab === t
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700',
              ].join(' ')}
            >
              {t === 'profile' ? 'Perfil' : 'Contraseña'}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="px-6 py-5">
          {tab === 'profile' && (
            <div className="space-y-4">
              {user?.name && (
                <div>
                  <label htmlFor="profile-name" className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={user.name}
                    disabled
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-gray-500 text-sm cursor-not-allowed"
                  />
                </div>
              )}
              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email ?? ''}
                  disabled
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-gray-500 text-sm cursor-not-allowed"
                />
              </div>
              <div>
                <label htmlFor="profile-role" className="block text-sm font-medium text-gray-700 mb-1">
                  Rol
                </label>
                <input
                  id="profile-role"
                  type="text"
                  value={user?.role?.replace('_', ' ') ?? ''}
                  disabled
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-gray-500 text-sm capitalize cursor-not-allowed"
                />
              </div>
              <p className="text-xs text-gray-500">
                Para modificar datos de perfil, contactá al administrador del sistema.
              </p>
            </div>
          )}

          {tab === 'password' && (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label htmlFor="current-password" className="block text-sm font-medium text-gray-700 mb-1">
                  Contraseña actual
                </label>
                <input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 mb-1">
                  Nueva contraseña
                </label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmar nueva contraseña
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {passwordError && (
                <p role="alert" className="text-sm text-red-500">{passwordError}</p>
              )}
              {passwordSuccess && (
                <p role="status" className="text-sm text-green-600">{passwordSuccess}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors"
              >
                {loading ? 'Actualizando...' : 'Cambiar contraseña'}
              </button>
            </form>
          )}
        </div>

        {/* Footer with logout */}
        <div className="px-6 py-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-red-500 hover:text-red-700 font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-red-300 rounded"
          >
            <Icon name="logout" className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
