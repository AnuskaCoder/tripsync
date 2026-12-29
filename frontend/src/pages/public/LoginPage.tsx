import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, Mail, Lock, AlertCircle, MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading,    setIsLoading]    = useState(false);

  const from = new URLSearchParams(location.search).get('redirect') ||
    (location.state as { from?: { pathname: string } })?.from?.pathname ||
    '/dashboard';

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch {
      toast.error('Incorrect email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-teal-900">
        {/* Grid pattern */}
        <div className="absolute inset-0 bg-grid-navy bg-grid opacity-20" />
        {/* Blobs */}
        <div className="absolute top-1/4 -left-24 w-80 h-80 bg-primary-600/30 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl" />

        <div className="relative flex flex-col justify-between p-12 w-full">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur border border-white/20">
              <MapPin className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white">TripSync</span>
          </Link>

          {/* Centre quote */}
          <div>
            <h2 className="text-4xl font-bold text-white leading-tight mb-4">
              Every Journey.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-teal-400">
                In Sync.
              </span>
            </h2>
            <p className="text-navy-300 text-lg leading-relaxed max-w-sm">
              Plan trips, split expenses, and share memories — all in one place.
            </p>
          </div>

          {/* Social proof */}
          <div className="flex items-center gap-4">
            <div className="flex -space-x-2">
              {['PM','AK','DN','RV'].map((i,k) => (
                <div key={k} className="h-9 w-9 rounded-full border-2 border-navy-800 bg-gradient-to-br from-primary-500 to-teal-500 flex items-center justify-center text-white text-xs font-bold">{i}</div>
              ))}
            </div>
            <div>
              <p className="text-white text-sm font-medium">Join thousands of travellers</p>
              <p className="text-navy-400 text-xs">splitting smarter every day</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <Link to="/" className="flex lg:hidden items-center gap-2 mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600">
              <MapPin className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="text-lg font-bold text-navy-900">TripSync</span>
          </Link>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-navy-900">Sign in</h1>
            <p className="mt-1.5 text-navy-500 text-sm">
              Don't have an account?{' '}
              <Link to="/register" className="link">Create one free</Link>
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {/* Email */}
            <div>
              <label htmlFor="email" className="label">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
                <input
                  {...register('email')}
                  id="email" type="email" autoComplete="email"
                  placeholder="you@example.com"
                  className={cn('input pl-10', errors.email && 'input-error')}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3.5 w-3.5" />{errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="label mb-0">Password</label>
                <Link to="/forgot-password" className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                  Forgot?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
                <input
                  {...register('password')}
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={cn('input pl-10 pr-10', errors.password && 'input-error')}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-600 transition-colors p-0.5"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3.5 w-3.5" />{errors.password.message}
                </p>
              )}
            </div>

            <button type="submit" disabled={isLoading}
              className="w-full btn-primary btn-lg mt-2 group">
              {isLoading
                ? <Loader2 className="h-5 w-5 animate-spin" />
                : <>Sign in <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" /></>
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
