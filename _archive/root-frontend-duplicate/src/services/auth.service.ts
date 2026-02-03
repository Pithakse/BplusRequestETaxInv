import { authAdapter } from '@/lib/api-config';
import { AuthSession } from '@/adapters/types';

export class AuthService {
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
}

export const authService = new AuthService();
