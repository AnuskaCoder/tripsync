import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { ForgotPasswordPage } from '@/pages/public/ForgotPasswordPage';
import { InvitationAcceptPage } from '@/pages/public/InvitationAcceptPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { MyTripsPage } from '@/pages/dashboard/MyTripsPage';
import { CreateTripPage } from '@/pages/dashboard/CreateTripPage';
import { TripLayout } from '@/components/layout/TripLayout';
import { TripOverviewPage } from '@/pages/trip/overview/TripOverviewPage';
import { TripItineraryPage } from '@/pages/trip/itinerary/TripItineraryPage';
import { TripExpensesPage } from '@/pages/trip/expenses/TripExpensesPage';
import { TripSettlementsPage } from '@/pages/trip/settlements/TripSettlementsPage';
import { TripParticipantsPage } from '@/pages/trip/participants/TripParticipantsPage';
import { TripAICopilotPage } from '@/pages/trip/ai-copilot/TripAICopilotPage';
import { TripMemoriesPage } from '@/pages/trip/memories/TripMemoriesPage';
import { TripAnalyticsPage } from '@/pages/trip/analytics/TripAnalyticsPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import { GlobalAnalyticsPage } from '@/pages/dashboard/GlobalAnalyticsPage';
import { ResetPasswordPage } from '@/pages/public/ResetPasswordPage';
import { StaticInfoPage } from '@/pages/public/StaticInfoPage';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/terms" element={<StaticInfoPage variant="terms" route="terms" />} />
          <Route path="/privacy" element={<StaticInfoPage variant="privacy" route="privacy" />} />
          <Route path="/invite/:token" element={<InvitationAcceptPage />} />
        </Route>

        {/* Protected Routes with Main Layout */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/trips" element={<MyTripsPage />} />
          <Route path="/trips/new" element={<CreateTripPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/analytics" element={<GlobalAnalyticsPage />} />
        </Route>

        {/* Trip-specific Routes with Trip Layout */}
        <Route element={<ProtectedRoute><TripLayout /></ProtectedRoute>}>
          <Route path="/trips/:tripId" element={<TripOverviewPage />} />
          <Route path="/trips/:tripId/itinerary" element={<TripItineraryPage />} />
          <Route path="/trips/:tripId/expenses" element={<TripExpensesPage />} />
          <Route path="/trips/:tripId/settlements" element={<TripSettlementsPage />} />
          <Route path="/trips/:tripId/participants" element={<TripParticipantsPage />} />
          <Route path="/trips/:tripId/ai-copilot" element={<TripAICopilotPage />} />
          <Route path="/trips/:tripId/memories" element={<TripMemoriesPage />} />
          <Route path="/trips/:tripId/analytics" element={<TripAnalyticsPage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;