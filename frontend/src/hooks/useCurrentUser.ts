import { useState } from 'react';
import { getUser } from '../services/api';
import type { User } from '../types';

/**
 * Returns the authenticated user from localStorage.
 * Reads only once per component mount (lazy initial state).
 */
export function useCurrentUser(): User | null {
  const [user] = useState<User | null>(() => getUser());
  return user;
}
