import { useState, useEffect, useCallback } from 'react';
import { authApi } from '@/services/api';
import type { User } from '@/types';

const TOKEN_KEY = 'skkn_token';
const USER_KEY = 'skkn_user';

export function useAuth() {
  const [user, setUser] = useState<User | null>({
    username: 'admin',
    role: 'admin',
    displayName: 'Admin System',
  });
  const [loading, setLoading] = useState(false);

  // Verify token on mount - Bypassed
  useEffect(() => {
    setLoading(false);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const mockAdmin: User = {
      username: 'admin',
      role: 'admin',
      displayName: 'Admin System',
    };
    setUser(mockAdmin);
    return mockAdmin;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  return {
    user,
    loading,
    login,
    logout,
    isAdmin: user?.role === 'admin',
    isAuthenticated: !!user,
  };
}
