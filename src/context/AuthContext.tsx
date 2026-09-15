import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserRecord, AuthContextType } from '@/types';
import { fetchSheet } from '@/api/client';
import { DB_SHEETS } from '@/constants/api';
import { STRINGS } from '@/constants/strings';

const STORAGE_KEY = '@youth_service_auth_user';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Restore session from AsyncStorage on app launch
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedUser = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedUser) {
          const parsed: UserRecord = JSON.parse(storedUser);
          setUser(parsed);
        }
      } catch (error) {
        console.error('[AuthContext] Failed to restore session:', error);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (
    phone: string,
    password: string,
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);
      const cleanInput = phone.trim().replace(/\s+/g, '');
      const cleanPassword = password.trim();
      const users = await fetchSheet<UserRecord>(DB_SHEETS.users);

      const matchedUser = users.find((u) => {
        const userPhone = String(u.phone).trim().replace(/\s+/g, '');
        return userPhone === cleanInput;
      });

      if (!matchedUser) {
        return {
          success: false,
          error: STRINGS.userNotFound,
        };
      }

      const storedPassword = String(matchedUser.password ?? '').trim();
      if (storedPassword !== cleanPassword) {
        return {
          success: false,
          error: STRINGS.invalidPasswordError,
        };
      }

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(matchedUser));
      setUser(matchedUser);

      return { success: true };
    } catch (error) {
      console.error('[AuthContext] Login failed:', error);
      const message = error instanceof Error ? error.message : STRINGS.networkError;
      return {
        success: false,
        error: message,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setIsLoading(true);
      await AsyncStorage.removeItem(STORAGE_KEY);
      setUser(null);
    } catch (error) {
      console.error('[AuthContext] Logout failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
