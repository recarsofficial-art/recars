'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthUser } from './types';

interface AuthContextType {
  user: AuthUser | null;
  authToken: string | null;
  isAuthModalOpen: boolean;
  authMode: 'login' | 'signup';
  openLogin: () => void;
  openSignup: () => void;
  closeAuthModal: () => void;
  sendOtp: (
    phoneOrEmail: string,
    purpose?: 'login' | 'delete_account'
  ) => Promise<{ success: boolean; message?: string }>;
  login: (
    phoneOrEmail: string,
    otp?: string,
    firebaseIdToken?: string
  ) => Promise<{ success: boolean; message?: string }>;
  signup: (data: {
    name: string;
    phone: string;
    email: string;
    city: string;
    otp?: string;
    firebaseIdToken?: string;
  }) => Promise<{ success: boolean; message?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; message?: string }>;
  loginWithApple: () => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'recars_authenticated_user';
const AUTH_TOKEN_KEY = 'recars_auth_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  useEffect(() => {
    let active = true;
    let storedToken: string | null = null;
    try {
      const storedUser = localStorage.getItem(AUTH_STORAGE_KEY);
      storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
      if (storedUser && storedToken) {
        setUser(JSON.parse(storedUser));
        setAuthToken(storedToken);
      } else if (storedUser && !storedToken) {
        // Legacy unverified localStorage-only user must re-authenticate
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore
    }

    // Verify authoritative session with backend
    if (storedToken) {
      fetch('/api/auth', {
        headers: { Authorization: `Bearer ${storedToken}` },
        credentials: 'include',
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data) return;
          if (data.authenticated === false) {
            setUser(null);
            setAuthToken(null);
            localStorage.removeItem(AUTH_STORAGE_KEY);
            localStorage.removeItem(AUTH_TOKEN_KEY);
          } else if (data.authenticated && data.user) {
            setUser(data.user);
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data.user));
          }
        })
        .catch(() => {
          // Offline tolerance: keep token until network check completes
        });
    }

    return () => {
      active = false;
    };
  }, []);

  const openLogin = () => {
    setAuthMode('login');
    setIsAuthModalOpen(true);
  };

  const openSignup = () => {
    setAuthMode('signup');
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const safeErrorMessage = (msg?: string, fallback = 'Authentication is temporarily unavailable. Please try again.'): string => {
    if (!msg) return fallback;
    const lower = msg.toLowerCase();
    if (
      lower.includes('emaxconn') ||
      lower.includes('pool_size') ||
      lower.includes('postgres') ||
      lower.includes('relation') ||
      lower.includes('database') ||
      lower.includes('connection') ||
      lower.includes('failed to fetch') ||
      lower.includes('networkerror') ||
      lower.includes('timeout') ||
      lower.includes('500') ||
      lower.includes('503') ||
      lower.includes('internal server')
    ) {
      return fallback;
    }
    return msg;
  };

  const persistSession = (nextUser: AuthUser, token?: string) => {
    setUser(nextUser);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    if (token) {
      setAuthToken(token);
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    }
  };

  const sendOtp = async (phoneOrEmail: string, purpose: 'login' | 'delete_account' = 'login') => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_otp', phoneOrEmail, purpose }),
      });
      const data = await res.json();
      if (data.success) {
        return { success: true, message: data.message };
      }
      return { success: false, message: data.error || 'Could not send verification code.' };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : undefined;
      return { success: false, message: safeErrorMessage(msg, 'Unable to send verification code right now.') };
    }
  };

  const login = async (phoneOrEmail: string, otp?: string, firebaseIdToken?: string) => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'login', phoneOrEmail, otp, firebaseIdToken }),
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        persistSession(data.user, data.token);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: safeErrorMessage(data.error, 'Login failed. Please verify your code.') };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : undefined;
      return { success: false, message: safeErrorMessage(msg) };
    }
  };

  const signup = async (formData: {
    name: string;
    phone: string;
    email: string;
    city: string;
    otp?: string;
    firebaseIdToken?: string;
  }) => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'signup', ...formData }),
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        persistSession(data.user, data.token);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: safeErrorMessage(data.error, 'Signup failed. Please try again.') };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : undefined;
      return { success: false, message: safeErrorMessage(msg, 'Signup is temporarily unavailable.') };
    }
  };

  const loginWithGoogle = async () => {
    try {
      const { Capacitor } = await import('@capacitor/core');
      const isNative = Capacitor.isNativePlatform();

      let idToken = '';
      let firebaseIdToken = '';

      if (isNative) {
        try {
          const { SocialLogin } = await import('@capgo/capacitor-social-login');
          const googleClientId = '1050261472123-i5310up0rkp01ukjvi5img71ojbhnnt0.apps.googleusercontent.com';
          await SocialLogin.initialize({
            google: {
              webClientId: googleClientId,
              iOSClientId: googleClientId,
              iOSServerClientId: googleClientId,
              mode: 'online',
            },
          });
          const res = await SocialLogin.login({
            provider: 'google',
            options: {
              scopes: ['email', 'profile'],
            },
          });

          if (res?.result && 'idToken' in res.result && res.result.idToken) {
            idToken = res.result.idToken;
          }
        } catch (nativeErr: any) {
          console.warn('Native Google Auth note:', nativeErr);
          const msg = (nativeErr?.message || String(nativeErr) || '').toLowerCase();
          if (msg.includes('cancel') || nativeErr?.code === 'USER_CANCELLED' || msg.includes('16:')) {
            return { success: false, message: 'Google sign in was cancelled.' };
          }
          if (msg.includes('10:') || msg.includes('developer_error')) {
            return {
              success: false,
              message: 'Google Sign-In configuration is being synced. Please sign in with your verified email.',
            };
          }
          if (nativeErr === 0 || msg === '0' || msg.includes('no credential') || msg.includes('no presenting view controller')) {
            return {
              success: false,
              message: 'Please ensure a Google account is active in device Settings, or sign in via email.',
            };
          }
          return { success: false, message: safeErrorMessage(msg, 'Google sign in is temporarily unavailable.') };
        }
      } else {
        const { signInWithPopup, GoogleAuthProvider } = await import('firebase/auth');
        const { auth, googleProvider } = await import('./firebase');

        const cred = await signInWithPopup(auth, googleProvider);
        const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
        idToken = oauthCred?.idToken || '';
        firebaseIdToken = await cred.user.getIdToken();
      }

      if (!idToken && !firebaseIdToken) {
        return { success: false, message: 'Google sign in could not retrieve a verified token. Please try again.' };
      }

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'google',
          idToken,
          firebaseIdToken,
        }),
      });

      const data = await res.json();
      if (data.success && data.user && data.token) {
        persistSession(data.user, data.token);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: safeErrorMessage(data.error, 'Google sign in failed. Please try again.') };
    } catch (e: any) {
      console.warn('Google Auth Handled Error:', e);
      const msg = (e?.message || String(e) || '').toLowerCase();
      if (
        msg.includes('popup-closed-by-user') ||
        msg.includes('cancelled') ||
        msg.includes('canceled') ||
        e?.code === 'auth/popup-closed-by-user' ||
        e?.code === 'USER_CANCELLED'
      ) {
        return { success: false, message: 'Google sign in was cancelled.' };
      }
      if (msg.includes('auth/unauthorized-domain')) {
        return {
          success: false,
          message: 'This domain is not authorized in Firebase Auth.',
        };
      }
      return { success: false, message: safeErrorMessage(e?.message, 'Google sign in is temporarily unavailable.') };
    }
  };

  const loginWithApple = async () => {
    try {
      const { Capacitor } = await import('@capacitor/core');
      let identityToken = '';
      let firebaseIdToken = '';

      if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios') {
        const { SignInWithApple } = await import('@capacitor-community/apple-sign-in');
        const res = await SignInWithApple.authorize({
          clientId: 'in.recars.app',
          redirectURI: 'https://recars.in',
          scopes: 'email name',
        });
        identityToken = res.response.identityToken || '';
      } else {
        const { OAuthProvider, signInWithPopup } = await import('firebase/auth');
        const { auth } = await import('./firebase');
        const appleProvider = new OAuthProvider('apple.com');
        appleProvider.addScope('email');
        appleProvider.addScope('name');

        const cred = await signInWithPopup(auth, appleProvider);
        firebaseIdToken = await cred.user.getIdToken();
      }

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'apple',
          identityToken,
          firebaseIdToken,
        }),
      });

      const data = await res.json();
      if (data.success && data.user && data.token) {
        persistSession(data.user, data.token);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: safeErrorMessage(data.error, 'Apple sign in failed. Please try again.') };
    } catch (e: any) {
      const msg = (e?.message || String(e) || '').toLowerCase();
      if (msg.includes('canceled') || msg.includes('cancelled') || e?.code === '1001') {
        return { success: false, message: 'Apple sign in was cancelled.' };
      }
      return { success: false, message: safeErrorMessage(e?.message, 'Apple sign in is temporarily unavailable.') };
    }
  };

  const logout = async () => {
    setUser(null);
    setAuthToken(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch {}
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authToken,
        isAuthModalOpen,
        authMode,
        openLogin,
        openSignup,
        closeAuthModal,
        sendOtp,
        login,
        signup,
        loginWithGoogle,
        loginWithApple,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
