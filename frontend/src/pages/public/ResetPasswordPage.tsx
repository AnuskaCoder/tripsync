import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Briefcase, Lock, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { api } from '@/services/api';

const resetSchema = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ResetForm = z.infer<typeof resetSchema>;

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (data: ResetForm) => {
    if (!token) {
      toast.error('Missing reset token. Please use the link from your email.');
      return;
    }
    setIsLoading(true);
    try {
      // Contract: POST /v1/auth/reset-password { token, newPassword }
      // Backend DTO currently binds the field as `password`; send both so either binding works.
      await api.post('/v1/auth/reset-password', { token, newPassword: data.newPassword, password: data.newPassword });
      toast.success('Password reset successful. Please sign in.');
      navigate('/login', { replace: true });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to reset password';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6" aria-label="TripSync Home">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600">
              <Briefcase className="h-6 w-6 text-white" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold text-navy-900">TripSync</span>
          </Link>
          <h1 className="text-2xl font-bold text-navy-900">Reset password</h1>
          <p className="mt-2 text-navy-600">Enter a new password for your account</p>
        </div>

        {!token && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>No reset token found in the link. Please request a new reset from the <Link to="/forgot-password" className="font-medium underline">forgot password</Link> page.</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div>
            <label htmlFor="newPassword" className="label">New password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
              <input
                {...register('newPassword')}
                id="newPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={cn('input pl-10 pr-10', errors.newPassword && 'input-error')}
                placeholder="••••••••"
              />
              <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-600" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {errors.newPassword && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.newPassword.message}</p>}
          </div>
          <div>
            <label htmlFor="confirmPassword" className="label">Confirm new password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
              <input
                {...register('confirmPassword')}
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={cn('input pl-10', errors.confirmPassword && 'input-error')}
                placeholder="••••••••"
              />
            </div>
            {errors.confirmPassword && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.confirmPassword.message}</p>}
          </div>
          <button type="submit" disabled={isLoading || !token} className="w-full btn-primary btn-lg py-3">
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : 'Reset Password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-navy-600">
          <Link to="/login" className="font-medium text-primary-600 hover:text-primary-700">Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
