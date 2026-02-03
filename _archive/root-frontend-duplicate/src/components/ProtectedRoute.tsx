import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  // Wait for auth state to be determined before making any decisions
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">กำลังตรวจสอบสิทธิ์...</span>
      </div>
    );
  }

  // Only redirect after loading is complete and we confirm no user
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};
