import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Briefcase, ArrowLeft, Loader2, MapPin, Calendar, DollarSign, Save, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import type { CurrencyCode } from '@/types';

const createTripSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().max(1000).optional(),
  destination: z.string().min(2, 'Destination is required').max(255),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  currency: z.string().length(3, 'Currency code must be 3 characters'),
  estimatedBudgetMinor: z.coerce.number().min(0).optional(),
  timezone: z.string().min(1, 'Timezone is required'),
}).refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
  message: 'End date must be after start date',
  path: ['endDate'],
});

type CreateTripFormInput = z.input<typeof createTripSchema>;
type CreateTripForm = z.output<typeof createTripSchema>;

const currencies = [
  { code: 'INR', name: 'Indian Rupee (₹)' },
  { code: 'USD', name: 'US Dollar ($)' },
  { code: 'EUR', name: 'Euro (€)' },
  { code: 'GBP', name: 'British Pound (£)' },
];

const timezones = [
  'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'America/New_York', 'America/Los_Angeles', 'America/Chicago',
  'Australia/Sydney', 'Pacific/Auckland',
];

export function CreateTripPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateTripFormInput, unknown, CreateTripForm>({
    resolver: zodResolver(createTripSchema),
    defaultValues: {
      title: '',
      description: '',
      destination: '',
      startDate: '',
      endDate: '',
      currency: 'INR',
      estimatedBudgetMinor: undefined,
      timezone: 'Asia/Kolkata',
    },
  });

  const onSubmit = async (data: CreateTripForm) => {
    setIsSubmitting(true);
    try {
      const trip = await tripApi.createTrip({
        title: data.title,
        description: data.description,
        destination: data.destination,
        startDate: data.startDate,
        endDate: data.endDate,
        currency: data.currency as CurrencyCode,
        estimatedBudgetMinor: data.estimatedBudgetMinor ? Math.round(data.estimatedBudgetMinor * 100) : undefined,
        timezone: data.timezone,
      });
      toast.success('Trip created successfully!');
      navigate(`/trips/${trip.id}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create trip';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartDateChange = (value: string) => {
    setValue('startDate', value);
    const endDate = watch('endDate');
    if (!endDate && value) {
      const nextDay = new Date(value);
      nextDay.setDate(nextDay.getDate() + 1);
      setValue('endDate', nextDay.toISOString().split('T')[0]);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/trips" className="btn-ghost p-2" aria-label="Back to trips">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Create New Trip</h1>
          <p className="text-navy-600 mt-1">Plan your next adventure with TripSync</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="card overflow-hidden" noValidate>
        <div className="card-body space-y-8">
          {/* Basic Info */}
          <section>
            <h2 className="text-lg font-semibold text-navy-900 mb-6 flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Basic Information
            </h2>
            <div className="space-y-6">
              <div>
                <label htmlFor="title" className="label">
                  Trip Title <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('title')}
                  id="title"
                  type="text"
                  className={cn('input', errors.title && 'input-error')}
                  placeholder="Kerala Backwaters Adventure"
                  aria-invalid={errors.title ? 'true' : 'false'}
                />
                {errors.title && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.title.message}</p>}
              </div>

              <div>
                <label htmlFor="destination" className="label">Destination <span className="text-red-500">*</span></label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
                  <input
                    {...register('destination')}
                    id="destination"
                    type="text"
                    className={cn('input pl-10', errors.destination && 'input-error')}
                    placeholder="Alleppey, Kerala, India"
                    aria-invalid={errors.destination ? 'true' : 'false'}
                  />
                </div>
                {errors.destination && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.destination.message}</p>}
              </div>

              <div>
                <label htmlFor="description" className="label">Description</label>
                <textarea
                  {...register('description')}
                  id="description"
                  rows={3}
                  className={cn('input', errors.description && 'input-error')}
                  placeholder="Brief description of your trip..."
                  aria-invalid={errors.description ? 'true' : 'false'}
                />
                {errors.description && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.description.message}</p>}
              </div>
            </div>
          </section>

          {/* Dates & Timezone */}
          <section>
            <h2 className="text-lg font-semibold text-navy-900 mb-6 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Dates & Timezone
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="startDate" className="label">Start Date <span className="text-red-500">*</span></label>
                <input
                  {...register('startDate', { onChange: (e) => handleStartDateChange(e.target.value) })}
                  id="startDate"
                  type="date"
                  className={cn('input', errors.startDate && 'input-error')}
                  aria-invalid={errors.startDate ? 'true' : 'false'}
                />
                {errors.startDate && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.startDate.message}</p>}
              </div>
              <div>
                <label htmlFor="endDate" className="label">End Date <span className="text-red-500">*</span></label>
                <input
                  {...register('endDate')}
                  id="endDate"
                  type="date"
                  className={cn('input', errors.endDate && 'input-error')}
                  aria-invalid={errors.endDate ? 'true' : 'false'}
                />
                {errors.endDate && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.endDate.message}</p>}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="timezone" className="label">Timezone</label>
                <select
                  {...register('timezone')}
                  id="timezone"
                  className="input"
                >
                  {timezones.map((tz) => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Budget & Currency */}
          <section>
            <h2 className="text-lg font-semibold text-navy-900 mb-6 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Budget & Currency
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="currency" className="label">Currency</label>
                <select
                  {...register('currency')}
                  id="currency"
                  className="input"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="estimatedBudgetMinor" className="label">Estimated Budget (optional)</label>
                <div className="relative">
                  <input
                    {...register('estimatedBudgetMinor', { valueAsNumber: true })}
                    id="estimatedBudgetMinor"
                    type="number"
                    min="0"
                    step="10000"
                    className={cn('input', errors.estimatedBudgetMinor && 'input-error')}
                    placeholder="50000"
                    aria-invalid={errors.estimatedBudgetMinor ? 'true' : 'false'}
                  />
                </div>
                {errors.estimatedBudgetMinor && <p className="mt-1.5 text-sm text-red-600" role="alert">{errors.estimatedBudgetMinor.message}</p>}
                <p className="mt-1 text-xs text-navy-500">Enter amount in major units (e.g., 50000 for ₹50,000)</p>
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-navy-200">
            <Link to="/trips" className="btn-secondary flex-1 sm:flex-none">
              <X className="h-4 w-4 mr-2" aria-hidden="true" />
              Cancel
            </Link>
            <button type="submit" disabled={isSubmitting} className="btn-primary flex-1 sm:flex-none">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" aria-hidden="true" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" aria-hidden="true" />
                  Create Trip
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}