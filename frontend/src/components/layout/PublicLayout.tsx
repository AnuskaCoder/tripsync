import { Outlet, Link, useLocation } from "react-router-dom";
import { Briefcase } from "lucide-react";

export function PublicLayout() {
  const isLandingPage = useLocation().pathname === "/";
  return (
    <div className="min-h-screen bg-navy-50">
      {/* Header */}
      {!isLandingPage && (
        <header className="border-b border-navy-200 bg-white">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-6">
            <Link
              to="/"
              className="flex items-center gap-2"
              aria-label="TripSync Home"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
                <Briefcase className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <span className="font-semibold text-navy-900">TripSync</span>
            </Link>

            <nav
              className="flex items-center gap-4"
              aria-label="Public navigation"
            >
              <Link
                to="/login"
                className="text-sm font-medium text-navy-600 hover:text-navy-900"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
              >
                Get Started
              </Link>
            </nav>
          </div>
        </header>
      )}

      {/* Main content */}
      <main id="main-content" role="main">
        <Outlet />
      </main>

      {/* Footer */}
      {!isLandingPage && (
        <footer className="border-t border-navy-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-8 lg:px-6 lg:py-12">
            <p className="text-center text-sm text-navy-500">
              &copy; {new Date().getFullYear()} TripSync. All rights reserved.
            </p>
          </div>
        </footer>
      )}
    </div>
  );
}
