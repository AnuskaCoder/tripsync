import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, Mail, Lock, User, AlertCircle, MapPin, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';

const registerSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email:    z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});
type RegisterForm = z.infer<typeof registerSchema>;

function getStrength(pwd: string) {
  let s = 0;
  if (pwd.length >= 8)         s++;
  if (/[A-Z]/.test(pwd))       s++;
  if (/[a-z]/.test(pwd))       s++;
  if (/[0-9]/.test(pwd))       s++;
  if (/[^A-Za-z0-9]/.test(pwd)) s++;
  return s;
}

const STRENGTH_LABEL = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'];
const STRENGTH_COLOR = ['', 'bg-red-500', 'bg-amber-500', 'bg-yellow-400', 'bg-lime-500', 'bg-green-500'];

const perks = [
  'Smart expense splitting — 9 methods',
  'AI-generated trip itineraries',
  'UPI settlement with QR codes',
  'Shared photo and video memories',
];

export function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading,    setIsLoading]    = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const pwd      = watch('password') ?? '';
  const strength = getStrength(pwd);

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      await registerUser({ email: data.email, password: data.password, fullName: data.fullName });
      toast.success('Account created! Welcome to TripSync.');
      navigate('/dashboard', { replace: true });
    } catch {
      toast.error('Registration failed. Email may already be in use.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-5/12 relative overflow-hidden bg-gradient-to-br from-navy-900 via-primary-900 to-teal-900">
        <div className="absolute inset-0 bg-grid-navy bg-grid opacity-20" />
        <div className="absolute top-1/3 -left-16 w-72 h-72 bg-teal-600/25 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-0 w-80 h-80 bg-primary-600/25 rounded-full blur-3xl" />

        <div className="relative flex flex-col justify-between p-12 w-full">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur border border-white/20">
              <MapPin className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white">TripSync</span>
          </Link>

          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-bold text-white leading-tight mb-3">
                Travel together,<br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-teal-400">
                  settle smarter.
                </span>
              </h2>
              <p className="text-navy-300 leading-relaxed">
                Free forever for personal use. No credit card needed.
              </p>
            </div>
            <ul className="space-y-3">
              {perks.map(p => (
                <li key={p} className="flex items-center gap-3 text-sm text-navy-200">
                  <CheckCircle2 className="h-4 w-4 text-teal-400 flex-shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-navy-500 text-xs">
            By creating an account you agree to our{' '}
            <Link to="/terms" className="text-navy-300 hover:text-white underline">Terms</Link>
            {' '}and{' '}
            <Link to="/privacy" className="text-navy-300 hover:text-white underline">Privacy Policy</Link>.
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-white overflow-y-auto">
        <div className="w-full max-w-sm">
          <Link to="/" className="flex lg:hidden items-center gap-2 mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600">
              <MapPin className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="text-lg font-bold text-navy-900">TripSync</span>
          </Link>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-navy-900">Create your account</h1>
            <p className="mt-1.5 text-navy-500 text-sm">
              Already have one?{' '}
              <Link to="/login" className="link">Sign in</Link>
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Name */}
            <div>
              <label htmlFor="fullName" className="label">Full name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
                <input {...register('fullName')} id="fullName" type="text" autoComplete="name"
                  placeholder="Priya Mehta"
                  className={cn('input pl-10', errors.fullName && 'input-error')} />
              </div>
              {errors.fullName && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3.5 w-3.5" />{errors.fullName.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="label">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
                <input {...register('email')} id="email" type="email" autoComplete="email"
                  placeholder="you@example.com"
                  className={cn('input pl-10', errors.email && 'input-error')} />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3.5 w-3.5" />{errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
                <input {...register('password')} id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password" placeholder="Min. 8 characters"
                  className={cn('input pl-10 pr-10', errors.password && 'input-error')} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-600 p-0.5"
                  aria-label={showPassword ? 'Hide' : 'Show'}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {/* Strength bar */}
              {pwd.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1 h-1">
                    {[1,2,3,4,5].map(l => (
                      <div key={l} className={cn('flex-1 rounded-full transition-colors',
                        l <= strength ? STRENGTH_COLOR[strength] : 'bg-navy-200')} />
                    ))}
                  </div>
                  <p className="text-xs text-navy-500">{STRENGTH_LABEL[strength]}</p>
                </div>
              )}
              {errors.password && (
                <p className="mt-1 text-xs text-red-600 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3.5 w-3.5" />{errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm */}
            <div>
              <label htmlFor="confirmPassword" className="label">Confirm password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
                <input {...register('confirmPassword')} id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password" placeholder="••••••••"
                  className={cn('input pl-10', errors.confirmPassword && 'input-error')} />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1" role="alert">
                  <AlertCircle className="h-3.5 w-3.5" />{errors.confirmPassword.message}
                </p>
              )}
            </div>

            <button type="submit" disabled={isLoading}
              className="w-full btn-primary btn-lg mt-2 group">
              {isLoading
                ? <Loader2 className="h-5 w-5 animate-spin" />
                : <>Create account <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" /></>
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
