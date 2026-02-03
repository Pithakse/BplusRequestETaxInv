import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services/auth.service';
import { toast } from 'sonner';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('กรุณากรอกอีเมล');
      return;
    }
    setLoading(true);
    const { error } = await authService.requestPasswordReset(email.trim());
    setLoading(false);
    if (error) {
      toast.error(error.message || 'เกิดข้อผิดพลาด');
      return;
    }
    setSent(true);
    toast.success('ถ้าอีเมลนี้ลงทะเบียนในระบบ คุณจะได้รับลิงก์รีเซ็ตรหัสผ่านทางอีเมล');
  };

  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-xl">ส่งคำขอแล้ว</CardTitle>
            <CardDescription>
              ถ้าอีเมลนี้ลงทะเบียนในระบบ คุณจะได้รับลิงก์รีเซ็ตรหัสผ่านทางอีเมล (ตรวจสอบกล่องจดหมายและสแปม)
              ลิงก์หมดอายุใน 1 ชั่วโมง
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={() => navigate('/auth')}>
              กลับไปหน้าเข้าสู่ระบบ
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">ลืมรหัสผ่าน</CardTitle>
          <CardDescription>
            กรอกอีเมลที่ใช้สมัครสมาชิก ระบบจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">อีเมล</label>
              <Input
                type="email"
                placeholder="example@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'กำลังส่ง...' : 'ส่งลิงก์รีเซ็ตรหัสผ่าน'}
            </Button>
            <Link to="/auth">
              <Button type="button" variant="ghost" className="w-full">
                กลับไปหน้าเข้าสู่ระบบ
              </Button>
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

export default ForgotPassword;
