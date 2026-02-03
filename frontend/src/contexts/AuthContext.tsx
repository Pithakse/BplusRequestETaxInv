import React, { createContext, useContext, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { authService } from '@/services/auth.service';
import { AuthSession } from '@/adapters/types';

// Simplified user type for REST API auth
interface AppUser {
  id: string;
  email: string;
}

interface AuthContextType {
  user: AppUser | null;
  session: AuthSession | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signInWithLine: (idToken: string) => Promise<{ error: any }>;
  linkLine: (idToken: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = authService.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // THEN check for existing session (catch network error e.g. backend not running)
    authService.getSession()
      .then(({ session }) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      })
      .catch(() => {
        setSession(null);
        setUser(null);
        setLoading(false);
      });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const { error } = await authService.signUp(email, password, fullName);

      if (error) {
        toast({
          variant: "destructive",
          title: "เกิดข้อผิดพลาด",
          description: error.message
        });
      } else {
        toast({
          title: "สมัครสมาชิกสำเร็จ",
          description: "คุณสามารถเข้าสู่ระบบได้แล้ว"
        });
      }

      return { error };
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await authService.signIn(email, password);

      if (error) {
        toast({
          variant: "destructive",
          title: "เข้าสู่ระบบไม่สำเร็จ",
          description: "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
        });
      }

      return { error };
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
      return { error };
    }
  };

  const signInWithLine = async (idToken: string) => {
    try {
      const { session, error } = await authService.signInWithLine(idToken);
      if (error) {
        toast({
          variant: "destructive",
          title: "เข้าสู่ระบบด้วย LINE ไม่สำเร็จ",
          description: error.message
        });
        return { error };
      }
      if (session) {
        toast({ title: "เข้าสู่ระบบสำเร็จ" });
      }
      return { error: null };
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
      return { error };
    }
  };

  const linkLine = async (idToken: string) => {
    try {
      const { error } = await authService.linkLine(idToken);
      if (error) {
        toast({
          variant: "destructive",
          title: "ผูก LINE ไม่สำเร็จ",
          description: error.message
        });
        return { error };
      }
      toast({ title: "ผูกบัญชี LINE สำเร็จ" });
      return { error: null };
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
      return { error };
    }
  };

  const signOut = async () => {
    try {
      await authService.signOut();
      toast({
        title: "ออกจากระบบสำเร็จ"
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signInWithLine, linkLine, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
