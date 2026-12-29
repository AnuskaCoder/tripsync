import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Briefcase, Loader2, AlertCircle, CheckCircle, User, Lock } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { authApi } from '@/services/authApi';
import { api } from '@/services/api';

const invitationSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type InvitationForm = z.infer<typeof invitationSchema>;

interface InvitationData {
  tripTitle: string;
  invitedBy: string;
  role: string;
  email: string;
  familyName?: string;
}

export function InvitationAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState<InvitationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InvitationForm>({
    resolver: zodResolver(invitationSchema),
    defaultValues: { fullName: '', password: '', confirmPassword: '' },
  });

  const fetchInvitation = useCallback(async (inviteToken: string) => {
    try {
      const response = await api.get(`/v1/invitations/${inviteToken}`);
      setInvitation(response.data);
    } catch {
      toast.error('Invalid or expired invitation');
      navigate('/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (token) {
      fetchInvitation(token);
    }
  }, [token, fetchInvitation]);

  const onSubmit = async (data: InvitationForm) => {
    if (!token || !invitation) return;
    setIsSubmitting(true);
    try {
      await authApi.register({
        email: invitation.email,
        password: data.password,
        fullName: data.fullName,
      });
      // Accept invitation
      await api.post(`/v1/invitations/${token}/accept`);
      toast.success('Welcome to the trip!');
      setRegistered(true);
      setTimeout(() => navigate(`/trips`), 1500);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to accept invitation';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" aria-hidden="true" />
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50 px-4">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-navy-900 mb-2">Invalid Invitation</h1>
          <p className="text-navy-600 mb-6">This invitation link is invalid or has expired.</p>
          <Link to="/login" className="btn-primary">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  if (registered) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50 px-4">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4">
            <CheckCircle className="h-8 w-8 text-green-600" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-navy-900 mb-2">You're In!</h1>
          <p className="text-navy-600">Redirecting to your trip...</p>
        </div>
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold text-navy-900">Join <span className="text-primary-600">{invitation.tripTitle}</span></h1>
          <p className="mt-2 text-navy-600">Invited by {invitation.invitedBy}</p>
          {invitation.familyName && (
            <p className="mt-1 text-sm text-navy-500">
              You'll be added to <span className="font-medium">{invitation.familyName}</span> family
            </p>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div>
            <label htmlFor="fullName" className="label">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
              <input
                {...register('fullName')}
                id="fullName"
                type="text"
                autoComplete="name"
                className={cn('input pl-10', errors.fullName && 'input-error')}
                placeholder="John Doe"
                aria-invalid={errors.fullName ? 'true' : 'false'}
              />
            </div>
            {errors.fullName && (
              <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="label">
              Create Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
              <input
                {...register('password')}
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={cn('input pl-10 pr-10', errors.password && 'input-error')}
                placeholder="••••••••"
                aria-invalid={errors.password ? 'true' : 'false'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <Lock className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="label">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
              <input
                {...register('confirmPassword')}
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={cn('input pl-10', errors.confirmPassword && 'input-error')}
                placeholder="••••••••"
                aria-invalid={errors.confirmPassword ? 'true' : 'false'}
              />
            </div>
            {errors.confirmPassword && (
              <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="w-full btn-primary btn-lg py-3">
            {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Accept Invitation & Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-navy-600">
          Already have an account?{' '}
          <Link to={`/login?redirect=/invite/${token}`} className="font-medium text-primary-600 hover:text-primary-700">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  );
}