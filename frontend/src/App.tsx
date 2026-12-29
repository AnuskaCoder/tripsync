import { lazy, Suspense } from "react";
import { Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/features/auth/AuthContext";
import { MainLayout } from "@/components/layout/MainLayout";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { TripLayout } from "@/components/layout/TripLayout";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

const LandingPage = lazy(() =>
  import("@/pages/public/LandingPage").then((module) => ({
    default: module.LandingPage,
  })),
);
const LoginPage = lazy(() =>
  import("@/pages/public/LoginPage").then((module) => ({
    default: module.LoginPage,
  })),
);
const RegisterPage = lazy(() =>
  import("@/pages/public/RegisterPage").then((module) => ({
    default: module.RegisterPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import("@/pages/public/ForgotPasswordPage").then((module) => ({
    default: module.ForgotPasswordPage,
  })),
);
const InvitationAcceptPage = lazy(() =>
  import("@/pages/public/InvitationAcceptPage").then((module) => ({
    default: module.InvitationAcceptPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import("@/pages/public/ResetPasswordPage").then((module) => ({
    default: module.ResetPasswordPage,
  })),
);
const StaticInfoPage = lazy(() =>
  import("@/pages/public/StaticInfoPage").then((module) => ({
    default: module.StaticInfoPage,
  })),
);
const DashboardPage = lazy(() =>
  import("@/pages/dashboard/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  })),
);
const MyTripsPage = lazy(() =>
  import("@/pages/dashboard/MyTripsPage").then((module) => ({
    default: module.MyTripsPage,
  })),
);
const CreateTripPage = lazy(() =>
  import("@/pages/dashboard/CreateTripPage").then((module) => ({
    default: module.CreateTripPage,
  })),
);
const GlobalAnalyticsPage = lazy(() =>
  import("@/pages/dashboard/GlobalAnalyticsPage").then((module) => ({
    default: module.GlobalAnalyticsPage,
  })),
);
const TripOverviewPage = lazy(() =>
  import("@/pages/trip/overview/TripOverviewPage").then((module) => ({
    default: module.TripOverviewPage,
  })),
);
const TripItineraryPage = lazy(() =>
  import("@/pages/trip/itinerary/TripItineraryPage").then((module) => ({
    default: module.TripItineraryPage,
  })),
);
const TripExpensesPage = lazy(() =>
  import("@/pages/trip/expenses/TripExpensesPage").then((module) => ({
    default: module.TripExpensesPage,
  })),
);
const TripSettlementsPage = lazy(() =>
  import("@/pages/trip/settlements/TripSettlementsPage").then((module) => ({
    default: module.TripSettlementsPage,
  })),
);
const TripParticipantsPage = lazy(() =>
  import("@/pages/trip/participants/TripParticipantsPage").then((module) => ({
    default: module.TripParticipantsPage,
  })),
);
const TripAICopilotPage = lazy(() =>
  import("@/pages/trip/ai-copilot/TripAICopilotPage").then((module) => ({
    default: module.TripAICopilotPage,
  })),
);
const TripMemoriesPage = lazy(() =>
  import("@/pages/trip/memories/TripMemoriesPage").then((module) => ({
    default: module.TripMemoriesPage,
  })),
);
const TripAnalyticsPage = lazy(() =>
  import("@/pages/trip/analytics/TripAnalyticsPage").then((module) => ({
    default: module.TripAnalyticsPage,
  })),
);
const SettingsPage = lazy(() =>
  import("@/pages/settings/SettingsPage").then((module) => ({
    default: module.SettingsPage,
  })),
);
const NotificationsPage = lazy(() =>
  import("@/pages/notifications/NotificationsPage").then((module) => ({
    default: module.NotificationsPage,
  })),
);

function PageLoading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-navy-50"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 text-sm font-medium text-navy-600">
        <span
          className="h-5 w-5 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600"
          aria-hidden="true"
        />
        Loading page…
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route
              path="/terms"
              element={<StaticInfoPage variant="terms" route="terms" />}
            />
            <Route
              path="/privacy"
              element={<StaticInfoPage variant="privacy" route="privacy" />}
            />
            <Route path="/invite/:token" element={<InvitationAcceptPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/trips" element={<MyTripsPage />} />
            <Route path="/trips/new" element={<CreateTripPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/analytics" element={<GlobalAnalyticsPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute>
                <TripLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/trips/:tripId" element={<TripOverviewPage />} />
            <Route
              path="/trips/:tripId/itinerary"
              element={<TripItineraryPage />}
            />
            <Route
              path="/trips/:tripId/expenses"
              element={<TripExpensesPage />}
            />
            <Route
              path="/trips/:tripId/settlements"
              element={<TripSettlementsPage />}
            />
            <Route
              path="/trips/:tripId/participants"
              element={<TripParticipantsPage />}
            />
            <Route
              path="/trips/:tripId/ai-copilot"
              element={<TripAICopilotPage />}
            />
            <Route
              path="/trips/:tripId/memories"
              element={<TripMemoriesPage />}
            />
            <Route
              path="/trips/:tripId/analytics"
              element={<TripAnalyticsPage />}
            />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}

export default App;
