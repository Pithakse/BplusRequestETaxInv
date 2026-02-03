import { authAdapter } from '@/lib/api-config';
import { AuthSession } from '@/adapters/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

export interface AuthConfig {
  providers: string[];
  liffId: string;
}

export class AuthService {
  /**
   * Get auth provider config from backend (API mode only)
   */
  async getAuthConfig(): Promise<AuthConfig> {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/config`);
      if (!res.ok) return { providers: ['email'], liffId: '' };
      const data = await res.json();
      return {
        providers: Array.isArray(data.providers) ? data.providers : ['email'],
        liffId: data.liffId || ''
      };
    } catch {
      return { providers: ['email'], liffId: import.meta.env.VITE_LIFF_ID || '' };
    }
  }
  /**
   * Set up auth state change listener
   */
  onAuthStateChange(callback: (event: string, session: AuthSession | null) => void) {
    return authAdapter.onAuthStateChange(callback);
  }

  /**
   * Get current session
   */
  async getSession(): Promise<{ session: AuthSession | null; error: any }> {
    return await authAdapter.getSession();
  }

  /**
   * Sign up a new user
   */
  async signUp(email: string, password: string, fullName: string): Promise<{ error: any }> {
    return await authAdapter.signUp(email, password, fullName);
  }

  /**
   * Sign in with email and password
   */
  async signIn(email: string, password: string): Promise<{ error: any }> {
    const result = await authAdapter.signIn(email, password);
    return { error: result.error };
  }

  /**
   * Sign out current user
   */
  async signOut(): Promise<{ error: any }> {
    return await authAdapter.signOut();
  }

  /**
   * Sign in with LINE id_token (API mode only, when provider 'line' is enabled)
   */
  async signInWithLine(idToken: string): Promise<{ session: AuthSession | null; error: any }> {
    if (!authAdapter.signInWithLine) {
      return { session: null, error: { message: 'LINE login not supported' } };
    }
    return await authAdapter.signInWithLine(idToken);
  }

  /**
   * Link LINE account to current user (API mode only)
   */
  async linkLine(idToken: string): Promise<{ error: any }> {
    if (!authAdapter.linkLine) {
      return { error: { message: 'Link LINE not supported' } };
    }
    return await authAdapter.linkLine(idToken);
  }

  /**
   * Request password reset - send email with reset link (API mode only)
   */
  async requestPasswordReset(email: string): Promise<{ error: any }> {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!res.ok) {
        const err = await res.json();
        return { error: { message: err.detail || err.title || 'Request failed' } };
      }
      return { error: null };
    } catch (e: any) {
      return { error: { message: e.message || 'Network error' } };
    }
  }

  /**
   * Reset password with token from email (API mode only)
   */
  async resetPassword(token: string, newPassword: string): Promise<{ error: any }> {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword })
      });
      if (!res.ok) {
        const err = await res.json();
        return { error: { message: err.detail || err.title || 'Reset failed' } };
      }
      return { error: null };
    } catch (e: any) {
      return { error: { message: e.message || 'Network error' } };
    }
  }
}

export const authService = new AuthService();
