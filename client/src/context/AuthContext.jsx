import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth as useClerkAuth, useUser } from '@clerk/react';
import { apiRequest, setClerkTokenGetter } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { isLoaded, isSignedIn, getToken, signOut } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const [user, setUser] = useState(null);
  const [syncing, setSyncing] = useState(true);

  useEffect(() => {
    setClerkTokenGetter(() => getToken());
  }, [getToken]);

  const loadUser = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setUser(null);
      setSyncing(false);
      return;
    }
    setSyncing(true);
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
    } catch {
      setUser(
        clerkUser
          ? {
              id: clerkUser.id,
              name: clerkUser.fullName || clerkUser.firstName || 'Learner',
              email: clerkUser.primaryEmailAddress?.emailAddress || '',
              avatar_color: '#6366f1',
            }
          : null
      );
    } finally {
      setSyncing(false);
    }
  }, [isLoaded, isSignedIn, clerkUser]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const logout = async () => {
    await signOut({ redirectUrl: '/' });
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        clerkUser,
        isSignedIn: Boolean(isSignedIn),
        loading: !isLoaded || syncing,
        logout,
        reloadUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
