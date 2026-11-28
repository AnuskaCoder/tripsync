import { User, Bell, Shield, Palette, Globe, LogOut, Save, Camera, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { cn } from '@/utils/cn';
import { useAuth } from '@/features/auth/AuthContext';
import { toast } from 'react-hot-toast';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  upiId: z.string().optional(),
  timezone: z.string().min(1, 'Timezone is required'),
  locale: z.string().min(1, 'Language is required'),
});

type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type PasswordForm = z.infer<typeof passwordSchema>;

const timezones = ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney'];
const locales = ['en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'gu', 'mr'];

export function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'notifications' | 'preferences'>('profile');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'preferences', label: 'Preferences', icon: Palette },
  ];

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      upiId: user?.upiId || '',
      timezone: user?.timezone || 'Asia/Kolkata',
      locale: user?.locale || 'en',
    },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const handleProfileSubmit = async (data: ProfileForm) => {
    setIsSaving(true);
    try {
      await updateUser(data);
      toast.success('Profile updated successfully!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (data: PasswordForm) => {
    setIsSaving(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success('Password changed successfully!');
      passwordForm.reset();
    } catch {
      toast.error('Failed to change password');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAvatarPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Settings</h1>
        <p className="text-navy-600 mt-1">Manage your account and preferences</p>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="border-b border-navy-200">
          <nav className="flex gap-1 p-1" role="tablist">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  role="tab"
                  aria-selected={isActive}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive ? 'bg-primary-50 text-primary-700' : 'text-navy-600 hover:text-navy-900 hover:bg-navy-100'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <form onSubmit={profileForm.handleSubmit(handleProfileSubmit)} className="card-body space-y-6" noValidate>
            {/* Avatar */}
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-100 overflow-hidden">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar preview" className="h-full w-full object-cover" />
                  ) : user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl font-medium text-primary-600">{user?.fullName?.split(' ').map(n => n[0]).join('') || 'U'}</span>
                  )}
                </div>
                <label className="absolute bottom-0 right-0 btn-primary p-2 rounded-full" aria-label="Change avatar">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                </label>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-navy-900">Profile Photo</h3>
                <p className="text-sm text-navy-600">JPG, PNG up to 5MB. Square images work best.</p>
                {avatarPreview && (
                  <button type="button" onClick={() => setAvatarPreview(null)} className="mt-2 text-sm text-red-600 hover:text-red-700">
                    Remove photo
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="fullName" className="label">Full Name</label>
                <input
                  {...profileForm.register('fullName')}
                  id="fullName"
                  type="text"
                  className={cn('input', profileForm.formState.errors.fullName && 'input-error')}
                />
                {profileForm.formState.errors.fullName && (
                  <p className="mt-1.5 text-sm text-red-600" role="alert">{profileForm.formState.errors.fullName.message}</p>
                )}
              </div>
              <div>
                <label htmlFor="email" className="label">Email</label>
                <input
                  {...profileForm.register('email')}
                  id="email"
                  type="email"
                  className={cn('input', profileForm.formState.errors.email && 'input-error')}
                />
                {profileForm.formState.errors.email && (
                  <p className="mt-1.5 text-sm text-red-600" role="alert">{profileForm.formState.errors.email.message}</p>
                )}
              </div>
              <div>
                <label htmlFor="phone" className="label">Phone Number</label>
                <input
                  {...profileForm.register('phone')}
                  id="phone"
                  type="tel"
                  className={cn('input', profileForm.formState.errors.phone && 'input-error')}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <label htmlFor="upiId" className="label">UPI ID</label>
                <input
                  {...profileForm.register('upiId')}
                  id="upiId"
                  type="text"
                  className={cn('input', profileForm.formState.errors.upiId && 'input-error')}
                  placeholder="name@upi"
                />
                <p className="mt-1 text-xs text-navy-500">Used for receiving payments</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="timezone" className="label">Timezone</label>
                <select
                  {...profileForm.register('timezone')}
                  id="timezone"
                  className="input"
                >
                  {timezones.map((tz) => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="locale" className="label">Language</label>
                <select
                  {...profileForm.register('locale')}
                  id="locale"
                  className="input"
                >
                  {locales.map((loc) => (
                    <option key={loc} value={loc}>{loc.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-6 border-t border-navy-200">
              <button type="submit" disabled={isSaving} className="btn-primary">
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} className="card-body space-y-6 max-w-md" noValidate>
            <div>
              <h3 className="text-lg font-semibold text-navy-900 mb-4">Change Password</h3>
              <p className="text-navy-600 mb-6">Your password must be at least 8 characters long.</p>
            </div>

            <div>
              <label htmlFor="currentPassword" className="label">Current Password</label>
              <input
                {...passwordForm.register('currentPassword')}
                id="currentPassword"
                type="password"
                className={cn('input', passwordForm.formState.errors.currentPassword && 'input-error')}
                autoComplete="current-password"
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="mt-1.5 text-sm text-red-600" role="alert">{passwordForm.formState.errors.currentPassword.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="newPassword" className="label">New Password</label>
              <input
                {...passwordForm.register('newPassword')}
                id="newPassword"
                type="password"
                className={cn('input', passwordForm.formState.errors.newPassword && 'input-error')}
                autoComplete="new-password"
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="mt-1.5 text-sm text-red-600" role="alert">{passwordForm.formState.errors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="label">Confirm New Password</label>
              <input
                {...passwordForm.register('confirmPassword')}
                id="confirmPassword"
                type="password"
                className={cn('input', passwordForm.formState.errors.confirmPassword && 'input-error')}
                autoComplete="new-password"
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p className="mt-1.5 text-sm text-red-600" role="alert">{passwordForm.formState.errors.confirmPassword.message}</p>
              )}
            </div>

            <div className="flex justify-end pt-6 border-t border-navy-200">
              <button type="submit" disabled={isSaving} className="btn-primary">
                {isSaving ? 'Changing...' : 'Update Password'}
              </button>
            </div>

            <div className="pt-6 border-t border-navy-200">
              <h3 className="text-lg font-semibold text-navy-900 mb-4">Active Sessions</h3>
              <p className="text-navy-600 mb-4">Manage your logged-in devices</p>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-navy-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary-100">
                      <Globe className="h-5 w-5 text-primary-600" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-medium text-navy-900">Current Session</p>
                      <p className="text-sm text-navy-500">Chrome on Windows • Active now</p>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-700">Current</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-navy-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-navy-100">
                      <Globe className="h-5 w-5 text-navy-600" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-medium text-navy-900">Mobile App</p>
                      <p className="text-sm text-navy-500">iOS • Last active 2 hours ago</p>
                    </div>
                  </div>
                  <button className="btn-ghost btn-sm text-red-600 hover:bg-red-50">Revoke</button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="card-body space-y-6">
            <h3 className="text-lg font-semibold text-navy-900">Notification Preferences</h3>
            <p className="text-navy-600">Choose how you want to be notified</p>

            {[
              { id: 'trip_invitations', label: 'Trip Invitations', desc: 'When someone invites you to a trip' },
              { id: 'new_expenses', label: 'New Expenses', desc: 'When expenses are added to your trips' },
              { id: 'expense_modifications', label: 'Expense Changes', desc: 'When expenses are modified or deleted' },
              { id: 'settlement_reminders', label: 'Settlement Reminders', desc: 'Reminders to settle up with others' },
              { id: 'payment_confirmations', label: 'Payment Confirmations', desc: 'When payments are confirmed' },
              { id: 'ai_recommendations', label: 'AI Recommendations', desc: 'Smart savings and optimization tips' },
              { id: 'upcoming_activities', label: 'Upcoming Activities', desc: 'Reminders for scheduled activities' },
            ].map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 hover:bg-navy-50 rounded-lg">
                <div>
                  <p className="font-medium text-navy-900">{item.label}</p>
                  <p className="text-sm text-navy-500">{item.desc}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                </label>
              </div>
            ))}

            <div className="pt-6 border-t border-navy-200">
              <h3 className="text-lg font-semibold text-navy-900 mb-4">Email Notifications</h3>
              <p className="text-navy-600 mb-4">Receive email copies of important notifications</p>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                <span className="ml-3 text-navy-700">Send me email notifications</span>
              </label>
            </div>
          </div>
        )}

        {/* Preferences Tab */}
        {activeTab === 'preferences' && (
          <div className="card-body space-y-6">
            <h3 className="text-lg font-semibold text-navy-900">App Preferences</h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 hover:bg-navy-50 rounded-lg">
                <div>
                  <p className="font-medium text-navy-900">Default Currency</p>
                  <p className="text-sm text-navy-500">Used for new trips and expense entry</p>
                </div>
                <select className="input w-auto">
                  <option value="INR">Indian Rupee (₹)</option>
                  <option value="USD">US Dollar ($)</option>
                  <option value="EUR">Euro (€)</option>
                  <option value="GBP">British Pound (£)</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-4 hover:bg-navy-50 rounded-lg">
                <div>
                  <p className="font-medium text-navy-900">Date Format</p>
                  <p className="text-sm text-navy-500">How dates are displayed</p>
                </div>
                <select className="input w-auto">
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-4 hover:bg-navy-50 rounded-lg">
                <div>
                  <p className="font-medium text-navy-900">Theme</p>
                  <p className="text-sm text-navy-500">Choose your preferred color scheme</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn-secondary">Light</button>
                  <button className="btn-ghost">Dark</button>
                  <button className="btn-ghost">System</button>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-navy-200">
              <h3 className="text-lg font-semibold text-navy-900 mb-4">Danger Zone</h3>
              <p className="text-navy-600 mb-4">Irreversible actions</p>
              <div className="flex items-center justify-between p-4 rounded-lg bg-red-50 border border-red-200">
                <div>
                  <p className="font-medium text-red-700">Delete Account</p>
                  <p className="text-sm text-red-600">Permanently delete your account and all data</p>
                </div>
                <button className="btn-danger">Delete Account</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}