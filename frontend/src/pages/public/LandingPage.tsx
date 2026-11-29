import { Link } from 'react-router-dom';
import { Briefcase, Sparkles, Shield, Users, Smartphone, BarChart2, ArrowRight, CheckCircle, DollarSign } from 'lucide-react';

const features = [
  {
    icon: Sparkles,
    title: 'AI Travel Planner',
    description: 'Describe your dream trip in natural language and get a complete itinerary with budgets, activities, and recommendations.',
  },
  {
    icon: DollarSign,
    title: 'Smart Expense Splitting',
    description: 'Split expenses 9 different ways - equal, family-wise, percentage, weighted, or custom. Handles rounding perfectly.',
  },
  {
    icon: Users,
    title: 'Family & Group Management',
    description: 'Create families within trips, assign representatives, and manage permissions for seamless group coordination.',
  },
  {
    icon: Smartphone,
    title: 'UPI Payment Integration',
    description: 'Generate UPI deep links for instant settlements with Google Pay, PhonePe, and other UPI apps.',
  },
  {
    icon: BarChart2,
    title: 'Live Analytics & Reports',
    description: 'Real-time dashboards, category breakdowns, family-wise spending, and post-trip PDF reports.',
  },
  {
    icon: Shield,
    title: 'Secure & Private',
    description: 'JWT authentication, role-based access, encrypted data, and audit trails for all financial transactions.',
  },
];

const stats = [
  { value: '9', label: 'Split Methods' },
  { value: '100%', label: 'Accuracy' },
  { value: 'Real-time', label: 'Sync' },
  { value: 'Bank-grade', label: 'Security' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-navy-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-4 py-1.5 text-sm font-medium text-primary-700 mb-6">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>AI-Powered Travel Planning</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-navy-900 sm:text-6xl mb-6">
              Your AI-Powered{' '}
              <span className="text-primary-600">Travel Companion</span>
            </h1>
            <p className="text-lg text-navy-600 mb-10 max-w-2xl mx-auto">
              Plan, manage, optimize, and remember every journey. From smart expense splitting to AI-generated itineraries,
              TripSync handles the details so you can enjoy the adventure.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/register"
                className="w-full sm:w-auto rounded-lg bg-primary-600 px-8 py-3 text-base font-medium text-white hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
              >
                Start Free
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto rounded-lg border border-navy-300 bg-white px-8 py-3 text-base font-medium text-navy-700 hover:bg-navy-50 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary-100/50 blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-teal-100/50 blur-3xl" />
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-navy-900 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <dt className="text-3xl font-bold text-white sm:text-4xl">{stat.value}</dt>
                <dd className="mt-1 text-navy-300">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-navy-900 sm:text-4xl mb-4">
              Everything You Need for Perfect Trips
            </h2>
            <p className="text-lg text-navy-600 max-w-2xl mx-auto">
              Powerful features designed for real travelers, not demo scenarios.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="rounded-xl border border-navy-200 bg-white p-6 hover:shadow-soft transition-shadow"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 mb-4">
                    <Icon className="h-6 w-6 text-primary-600" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-navy-900 mb-2">{feature.title}</h3>
                  <p className="text-navy-600">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-navy-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-navy-900 sm:text-4xl mb-4">How It Works</h2>
            <p className="text-lg text-navy-600 max-w-2xl mx-auto">From planning to memories in four simple steps.</p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', title: 'Create Trip', desc: 'Add destination, dates, budget, and invite friends or family.' },
              { step: '02', title: 'AI Plans It', desc: 'Describe preferences and get a complete itinerary with costs.' },
              { step: '03', title: 'Track & Split', desc: 'Log expenses, auto-split fairly, and track who owes what.' },
              { step: '04', title: 'Settle & Remember', desc: 'Pay via UPI, view analytics, and relive memories forever.' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-600 text-white font-bold mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold text-navy-900 mb-2">{item.title}</h3>
                <p className="text-navy-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-navy-900">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl mb-4">Ready to Plan Your Next Adventure?</h2>
          <p className="text-navy-300 mb-8">Join thousands of travelers who trust TripSync for stress-free trips.</p>
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-8 py-3 text-base font-medium text-white hover:bg-primary-700 transition-colors"
          >
            Create Free Account
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
