import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { isApiMode } from '@/lib/api-config';
import { adminService } from '@/services/admin.service';
import { Shield, CheckCircle2, AlertTriangle, Loader2, ArrowRight } from 'lucide-react';

const AdminSetup: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Check if admin exists on mount
  useEffect(() => {
    checkAdminExists();
  }, []);

  const checkAdminExists = async () => {
    setLoading(true);
    setCheckError(null);
    
    try {
      // Use API mode (MSSQL backend)
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
      const response = await fetch(`${API_BASE_URL}/api/admin/check`);
      
      if (!response.ok) {
        throw new Error('ไม่สามารถตรวจสอบสถานะ admin ได้');
      }
      
      const data = await response.json();
      setAdminExists(data.adminExists);
    } catch (error: any) {
      console.error('Error checking admin:', error);
      setCheckError(error.message || 'เกิดข้อผิดพลาดในการตรวจสอบ');
      setAdminExists(null);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = (): string | null => {
    if (!email.trim()) return 'กรุณากรอกอีเมล';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'รูปแบบอีเมลไม่ถูกต้อง';
    if (!fullName.trim()) return 'กรุณากรอกชื่อ-นามสกุล';
    if (!password) return 'กรุณากรอกรหัสผ่าน';
    if (password.length < 8) return 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร';
    if (password !== confirmPassword) return 'รหัสผ่านไม่ตรงกัน';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validateForm();
    if (validationError) {
      toast({
        variant: 'destructive',
        title: 'ข้อมูลไม่ถูกต้อง',
        description: validationError
      });
      return;
    }

    setSubmitting(true);
    
    try {
      const { userId, error } = await adminService.setupFirstAdmin(email, password, fullName);
      
      if (error) {
        throw new Error(error.message || 'ไม่สามารถสร้าง admin ได้');
      }

      toast({
        title: 'สร้าง Admin สำเร็จ',
        description: 'คุณสามารถเข้าสู่ระบบได้แล้ว'
      });

      // Redirect to auth page
      setTimeout(() => {
        navigate('/auth');
      }, 1500);
      
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'เกิดข้อผิดพลาด',
        description: error.message || 'ไม่สามารถสร้าง admin ได้'
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">กำลังตรวจสอบสถานะระบบ...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (checkError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <CardTitle>ไม่สามารถตรวจสอบได้</CardTitle>
            <CardDescription>{checkError}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>ข้อผิดพลาด</AlertTitle>
              <AlertDescription>
                กรุณาตรวจสอบการเชื่อมต่อ API server และลองใหม่อีกครั้ง
              </AlertDescription>
            </Alert>
            <Button onClick={checkAdminExists} className="w-full">
              ลองใหม่อีกครั้ง
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Admin already exists
  if (adminExists) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle>ระบบพร้อมใช้งาน</CardTitle>
            <CardDescription>
              มี Admin ในระบบแล้ว คุณสามารถเข้าสู่ระบบได้
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle>การตั้งค่าเสร็จสมบูรณ์</AlertTitle>
              <AlertDescription>
                ระบบได้รับการตั้งค่า Admin เรียบร้อยแล้ว กรุณาเข้าสู่ระบบเพื่อใช้งาน
              </AlertDescription>
            </Alert>
            <Button onClick={() => navigate('/auth')} className="w-full">
              ไปยังหน้าเข้าสู่ระบบ
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Setup form (no admin exists)
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">ตั้งค่า Admin คนแรก</CardTitle>
          <CardDescription>
            ยังไม่มี Admin ในระบบ กรุณาสร้างบัญชี Admin เพื่อเริ่มต้นใช้งาน
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertTitle>การตั้งค่าครั้งแรก</AlertTitle>
              <AlertDescription>
                บัญชีนี้จะมีสิทธิ์ Admin สูงสุดในระบบ กรุณาเก็บรักษาข้อมูลให้ดี
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label htmlFor="fullName">ชื่อ-นามสกุล</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="ชื่อ นามสกุล"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">อีเมล</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">รหัสผ่าน</Label>
              <Input
                id="password"
                type="password"
                placeholder="อย่างน้อย 8 ตัวอักษร"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
                minLength={8}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">ยืนยันรหัสผ่าน</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="กรอกรหัสผ่านอีกครั้ง"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  กำลังสร้างบัญชี...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-4 w-4" />
                  สร้างบัญชี Admin
                </>
              )}
            </Button>
          </form>

        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSetup;
