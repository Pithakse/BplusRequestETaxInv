import { IAuthAdapter, AuthSession } from './types';

// REST API Auth Adapter (Express + MSSQL). No Supabase.
export class APIAuthAdapter implements IAuthAdapter {
  private baseUrl: string;
  private currentSession: AuthSession | null = null;
  private isRefreshing: boolean = false;
  private authCallbacks: Set<(event: string, session: AuthSession | null) => void> = new Set();

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    const stored = localStorage.getItem('auth_session');
    if (stored) {
      this.currentSession = JSON.parse(stored);
    }
  }

  private notifyAuthChange(event: string, session: AuthSession | null) {
    this.authCallbacks.forEach(callback => {
      try {
        callback(event, session);
      } catch (error) {
        console.error('Auth callback error:', error);
      }
    });
  }

  private isTokenExpiringSoon(): boolean {
    if (!this.currentSession?.expiresAt) {
      return false;
    }
    const now = Math.floor(Date.now() / 1000);
    const bufferSeconds = 5 * 60;
    return this.currentSession.expiresAt - now < bufferSeconds;
  }

  private async refreshSession(): Promise<boolean> {
    if (this.isRefreshing) {
      return false;
    }
    const refreshToken = this.currentSession?.refreshToken;
    if (!refreshToken) {
      return false;
    }
    this.isRefreshing = true;
    try {
      const response = await fetch(`${this.baseUrl}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });
      if (!response.ok) {
        this.isRefreshing = false;
        return false;
      }
      const data = await response.json();
      this.currentSession = data.session;
      localStorage.setItem('auth_session', JSON.stringify(data.session));
      this.isRefreshing = false;
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'auth_session',
        newValue: JSON.stringify(data.session)
      }));
      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      this.isRefreshing = false;
      return false;
    }
  }

  async signUp(email: string, password: string, fullName: string): Promise<{ error: any }> {
    const response = await fetch(`${this.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, fullName })
    });
    if (!response.ok) {
      const data = await response.json();
      return { error: { message: data.message || 'Registration failed' } };
    }
    return { error: null };
  }

  async signIn(email: string, password: string): Promise<{ session: AuthSession | null; error: any }> {
    const response = await fetch(`${this.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!response.ok) {
      const data = await response.json();
      return { session: null, error: { message: data.message || 'Login failed' } };
    }
    const data = await response.json();
    this.currentSession = data.session;
    localStorage.setItem('auth_session', JSON.stringify(data.session));
    this.notifyAuthChange('SIGNED_IN', data.session);
    return { session: data.session, error: null };
  }

  async signOut(): Promise<{ error: any }> {
    const token = this.currentSession?.accessToken;
    if (token) {
      await fetch(`${this.baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
    }
    this.currentSession = null;
    localStorage.removeItem('auth_session');
    this.notifyAuthChange('SIGNED_OUT', null);
    return { error: null };
  }

  async getSession(): Promise<{ session: AuthSession | null; error: any }> {
    if (!this.currentSession) {
      return { session: null, error: null };
    }
    if (this.isTokenExpiringSoon()) {
      const refreshed = await this.refreshSession();
      if (!refreshed) {
        this.currentSession = null;
        localStorage.removeItem('auth_session');
        return { session: null, error: { message: 'Session expired' } };
      }
      return { session: this.currentSession, error: null };
    }
    const response = await fetch(`${this.baseUrl}/api/auth/session`, {
      headers: { 'Authorization': `Bearer ${this.currentSession.accessToken}` }
    });
    if (!response.ok) {
      const refreshed = await this.refreshSession();
      if (refreshed) {
        return { session: this.currentSession, error: null };
      }
      this.currentSession = null;
      localStorage.removeItem('auth_session');
      return { session: null, error: { message: 'Session expired' } };
    }
    return { session: this.currentSession, error: null };
  }

  async getValidAccessToken(): Promise<string | null> {
    if (!this.currentSession) return null;
    if (this.isTokenExpiringSoon()) {
      const refreshed = await this.refreshSession();
      if (!refreshed) return null;
    }
    return this.currentSession.accessToken;
  }

  onAuthStateChange(callback: (event: string, session: AuthSession | null) => void) {
    this.authCallbacks.add(callback);
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth_session') {
        const newSession = e.newValue ? JSON.parse(e.newValue) : null;
        this.currentSession = newSession;
        callback(newSession ? 'SIGNED_IN' : 'SIGNED_OUT', newSession);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            this.authCallbacks.delete(callback);
            window.removeEventListener('storage', handleStorageChange);
          }
        }
      }
    };
  }
}
