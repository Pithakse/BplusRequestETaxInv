import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Link } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { authService, type AuthConfig } from '@/services/auth.service';
import { Separator } from '@/components/ui/separator';

const Auth = () => {
  const { user, signIn, signUp, signInWithLine } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [lineLoading, setLineLoading] = useState(false);
  const [authConfig, setAuthConfig] = useState<AuthConfig>({ providers: ['email'], liffId: '' });

  const loginSchema = useMemo(() => z.object({
    email: z.string().email(t('auth.validation.emailInvalid')),
    password: z.string().min(6, t('auth.validation.passwordMin'))
  }), [t]);

  const signupSchema = useMemo(() => loginSchema.extend({
    fullName: z.string().min(2, t('auth.validation.fullNameMin')).max(200, t('auth.validation.fullNameMax')),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: t('auth.validation.acceptTerms')
    })
  }).refine((data) => data.password === data.confirmPassword, {
    message: t('auth.validation.passwordMismatch'),
    path: ['confirmPassword']
  }), [loginSchema, t]);

  type LoginFormData = z.infer<typeof loginSchema>;
  type SignupFormData = z.infer<typeof signupSchema>;

  useEffect(() => {
    authService.getAuthConfig().then(setAuthConfig);
  }, []);

  const hasEmail = authConfig.providers.includes('email');
  const hasLine = authConfig.providers.includes('line');

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const signupForm = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      fullName: '',
      acceptTerms: false
    }
  });

  useEffect(() => {
    if (user) {
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);

  const handleLogin = async (data: LoginFormData) => {
    setIsLoading(true);
    const { error } = await signIn(data.email, data.password);
    if (!error) {
      navigate('/admin');
    }
    setIsLoading(false);
  };

  const handleSignup = async (data: SignupFormData) => {
    setIsLoading(true);
    const { error } = await signUp(data.email, data.password, data.fullName);
    if (!error) {
      navigate('/admin');
    }
    setIsLoading(false);
  };

  const handleLoginWithLine = async () => {
    if (!authConfig.liffId) {
      return;
    }
    setLineLoading(true);
    try {
      const liff = (await import('@line/liff')).default;
      await liff.init({ liffId: authConfig.liffId });
      if (!liff.isLoggedIn()) {
        liff.login();
        setLineLoading(false);
        return;
      }
      const idToken = liff.getIDToken?.();
      if (!idToken) {
        setLineLoading(false);
        return;
      }
      const { error } = await signInWithLine(idToken);
      if (!error) {
        navigate('/admin');
      }
    } catch (e) {
      console.error('LINE login error', e);
    }
    setLineLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">ระบบจัดการใบกำกับภาษี / Tax Invoice Management</CardTitle>
          <CardDescription>
            สำหรับเจ้าของร้าน / ผู้ดูแลระบบ
            <br />
            For store owners / administrators
            <br />
            <span className="text-xs">โหมดปัจจุบัน / Current: Custom API (MSSQL) - ยืนยันอีเมลก่อนใช้งาน / Email verification required</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={hasEmail ? 'login' : 'line'} className="w-full">
            {hasEmail && (
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">เข้าสู่ระบบ / Sign in</TabsTrigger>
                <TabsTrigger value="signup">สมัครสมาชิก / Sign up</TabsTrigger>
              </TabsList>
            )}
            
            {hasEmail && (
            <TabsContent value="login">
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
                    <FormField
                    control={loginForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>อีเมล / Email</FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="example@email.com" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>รหัสผ่าน / Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="••••••" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                        <div className="text-right">
                          <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                            ลืมรหัสผ่าน? / Forgot password?
                          </Link>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'กำลังเข้าสู่ระบบ... / Signing in...' : 'เข้าสู่ระบบ / Sign in'}
                  </Button>
                  {hasLine && (
                    <>
                      <Separator className="my-4" />
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        disabled={lineLoading}
                        onClick={handleLoginWithLine}
                      >
                        {lineLoading ? 'กำลังเข้าสู่ระบบ... / Signing in...' : 'เข้าสู่ระบบด้วย LINE / Sign in with LINE'}
                      </Button>
                    </>
                  )}
                </form>
              </Form>
            </TabsContent>
            )}
            
            {hasEmail && (
            <TabsContent value="signup">
              <Form {...signupForm}>
                <form onSubmit={signupForm.handleSubmit(handleSignup)} className="space-y-4">
                  <FormField
                    control={signupForm.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ชื่อ-นามสกุล / Full name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="ชื่อ นามสกุล / Full name" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={signupForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>อีเมล / Email</FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="example@email.com" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={signupForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>รหัสผ่าน / Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="••••••" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={signupForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ยืนยันรหัสผ่าน / Confirm password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="••••••" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={signupForm.control}
                    name="acceptTerms"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 bg-muted/30">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-sm font-normal cursor-pointer">
                            ยอมรับ / I accept{' '}
                            <Link 
                              to="/terms-of-service" 
                              target="_blank" 
                              className="text-primary underline hover:text-primary/80"
                            >
                              ข้อกำหนดและเงื่อนไข / Terms of Service
                            </Link>{' '}
                            และ / and{' '}
                            <Link 
                              to="/privacy-notice" 
                              target="_blank" 
                              className="text-primary underline hover:text-primary/80"
                            >
                              นโยบายความเป็นส่วนตัว / Privacy Notice
                            </Link>
                          </FormLabel>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <Button type="submit" className="w-full" disabled={isLoading || !signupForm.watch('acceptTerms')}>
                    {isLoading ? 'กำลังสมัครสมาชิก... / Signing up...' : 'สมัครสมาชิก / Sign up'}
                  </Button>
                </form>
              </Form>
            </TabsContent>
            )}

            {!hasEmail && hasLine && (
              <TabsContent value="line" className="mt-4">
                <Button
                  type="button"
                  className="w-full"
                  disabled={lineLoading}
                  onClick={handleLoginWithLine}
                >
                  {lineLoading ? 'กำลังเข้าสู่ระบบ... / Signing in...' : 'เข้าสู่ระบบด้วย LINE / Sign in with LINE'}
                </Button>
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Button variant="link" onClick={() => navigate('/')}>
            กลับไปหน้าแรก / Back to home
          </Button>
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => navigate('/admin-setup')}>
            ตั้งค่า Admin ครั้งแรก / Initial Admin setup (REST API/MSSQL)
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Auth;
