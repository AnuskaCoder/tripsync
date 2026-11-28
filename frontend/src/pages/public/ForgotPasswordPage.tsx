import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Briefcase, Mail, Loader2, ArrowLeft, CheckCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { authApi } from '@/services/authApi';

const forgotSchema = z.object({
  email: z.string().email('Invalid email address'),
});

type ForgotForm = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const [step, setStep] = useState<'request' | 'sent'>('request');
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotForm) => {
    setIsLoading(true);
    try {
      await authApi.forgotPassword(data.email);
      setStep('sent');
      reset();
    } catch {
      toast.error('Failed to send reset email');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6" aria-label="TripSync Home">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600">
              <Briefcase className="h-6 w-6 text-white" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold text-navy-900">TripSync</span>
          </Link>

          {step === 'request' ? (
            <>
              <h1 className="text-2xl font-bold text-navy-900">Forgot password?</h1>
              <p className="mt-2 text-navy-600">Enter your email and we'll send you a reset link</p>
            </>
          ) : (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 mb-4">
                <CheckCircle className="h-7 w-7 text-green-600" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-bold text-navy-900">Check your email</h1>
              <p className="mt-2 text-navy-600">We've sent a password reset link to your inbox</p>
            </>
          )}
        </div>

        {step === 'request' && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
                <input
                  {...register('email')}
                  id="email"
                  type="email"
                  autoComplete="email"
                  className={cn('input pl-10', errors.email && 'input-error')}
                  placeholder="you@example.com"
                  aria-invalid={errors.email ? 'true' : 'false'}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.email.message}</p>
              )}
            </div>

            <button type="submit" disabled={isLoading} className="w-full btn-primary btn-lg py-3">
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send Reset Link'}
            </button>
          </form>
        )}

        {step === 'sent' && (
          <div className="space-y-4">
            <p className="text-center text-navy-600">
              Didn't receive the email?{' '}
              <button onClick={() => setStep('request')} className="text-primary-600 hover:text-primary-700 font-medium">
                Send again
              </button>
            </p>
            <Link to="/login" className="block w-full text-center btn-secondary">
              <ArrowLeft className="h-4 w-4 mr-2" aria-hidden="true" />
              Back to Sign In
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-navy-600">
          <Link to="/login" className="font-medium text-primary-600 hover:text-primary-700">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}