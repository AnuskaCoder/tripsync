import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, DollarSign, Users, CreditCard, BarChart2, Images,
  ArrowRight, CheckCircle, Calendar, UserPlus, ChevronDown,
  MapPin, Shield, Zap, Star, Menu, X,
} from 'lucide-react';
import { cn } from '@/utils/cn';

// ─── Data ────────────────────────────────────────────────────────────────────

const features = [
  {
    icon: Sparkles,
    title: 'AI Travel Planner',
    description: 'Describe your dream trip and get a complete day-by-day itinerary with budgets, activities, and local recommendations.',
    color: 'bg-purple-100 text-purple-600',
  },
  {
    icon: DollarSign,
    title: 'Smart Expense Splitting',
    description: '9 ways to split: equal, family-wise, percentage, weighted, or mixed. Integer arithmetic — never off by a rupee.',
    color: 'bg-green-100 text-green-600',
  },
  {
    icon: Users,
    title: 'Family & Group Management',
    description: 'Create families within trips, assign roles, track per-family budgets and individual contributions in real time.',
    color: 'bg-teal-100 text-teal-600',
  },
  {
    icon: CreditCard,
    title: 'UPI Settlements',
    description: 'Generate UPI deep links and QR codes for instant settlement with any UPI app — never store PINs or credentials.',
    color: 'bg-orange-100 text-orange-600',
  },
  {
    icon: BarChart2,
    title: 'Live Analytics',
    description: 'Real-time dashboards, category breakdowns, family-wise spending, and AI-generated post-trip PDF reports.',
    color: 'bg-blue-100 text-blue-600',
  },
  {
    icon: Images,
    title: 'Shared Memories',
    description: 'Shared photo and video gallery with albums, comments, emoji reactions, and location tagging.',
    color: 'bg-pink-100 text-pink-600',
  },
];

const stats = [
  { value: '9', label: 'Split Methods' },
  { value: '100%', label: 'Rounding Accuracy' },
  { value: 'Real-time', label: 'Balance Sync' },
  { value: 'Bank-grade', label: 'Security' },
];

const steps = [
  {
    icon: Calendar,
    step: '01',
    title: 'Create your trip',
    description: 'Set your destination, dates, budget, and currency. Upload a cover image and configure privacy settings.',
  },
  {
    icon: UserPlus,
    step: '02',
    title: 'Invite your group',
    description: 'Send email invitations or share a link. Organise people into families, assign roles and permissions.',
  },
  {
    icon: CheckCircle,
    step: '03',
    title: 'Track and settle',
    description: 'Log expenses as they happen. The AI balances everything and suggests the minimum transfers to settle up.',
  },
];

const testimonials = [
  {
    name: 'Priya Mehta',
    role: 'Organised a Goa trip for 14 people',
    avatar: 'PM',
    color: 'bg-teal-100 text-teal-700',
    text: 'Managing expenses for two families plus four individual friends was a nightmare before TripSync. The mixed splitting saved us hours of spreadsheet work. The AI itinerary suggestion for Goa was spot on.',
  },
  {
    name: 'Arjun Kapoor',
    role: 'Manali family trip, 3 families',
    avatar: 'AK',
    color: 'bg-primary-100 text-primary-700',
    text: 'The family-size-based splitting automatically gave the right share to each family based on how many members we had. Settlements with UPI QR codes took 5 minutes instead of an hour of back-and-forth.',
  },
  {
    name: 'Deepika Nair',
    role: 'Kerala backwaters with college friends',
    avatar: 'DN',
    color: 'bg-purple-100 text-purple-700',
    text: "We used the AI Copilot to plan the entire Kerala backwaters trip in 20 minutes. It knew our budget, the season, and even suggested the best houseboat operators. The shared memories gallery is beautiful.",
  },
];

const faqs: { q: string; a: string }[] = [
  {
    q: 'How does TripSync split expenses between families?',
    a: 'TripSync supports nine splitting methods including family-wise equal, family-size proportional, and mixed splits where you can assign specific amounts to families and individuals simultaneously. All calculations use integer arithmetic in paise to avoid floating-point rounding errors.',
  },
  {
    q: 'Is UPI payment data stored securely?',
    a: 'TripSync only stores UPI IDs (the VPA identifier) for QR code generation. It never requests, stores, or transmits UPI PINs or banking credentials. Payment status is updated manually by participants or verified through webhooks from supported payment providers.',
  },
  {
    q: 'Can someone join a trip without creating an account?',
    a: 'No. All participants must have a TripSync account to join a trip. Invitation links make registration seamless — accepting an invitation creates an account in one step.',
  },
  {
    q: 'What AI model powers the Travel Copilot?',
    a: 'TripSync supports OpenAI GPT-4o, Anthropic Claude 3.5 Sonnet, and Google Gemini 1.5 Pro. The backend rotates between available models. AI API keys are kept server-side and are never exposed to the frontend.',
  },
  {
    q: 'Can I export expense and settlement data?',
    a: 'Yes. Every trip supports CSV and PDF export of expenses, settlements, and analytics. The AI also generates a post-trip narrative report with highlights, spending insights, and recommendations.',
  },
];

// ─── Subcomponents ────────────────────────────────────────────────────────────

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-navy-200 rounded-xl overflow-hidden">
      <button
        className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left bg-white hover:bg-navy-50 transition-colors"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="font-medium text-navy-900">{q}</span>
        <ChevronDown
          className={cn('h-5 w-5 text-navy-500 flex-shrink-0 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="px-6 pb-4 text-navy-600 text-sm leading-relaxed bg-white">
          {a}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white">

      {/* ── Sticky Nav ── */}
      <header className="sticky top-0 z-50 bg-navy-900/95 backdrop-blur border-b border-navy-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link to="/" className="flex items-center gap-2" aria-label="TripSync">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
                <MapPin className="h-4 w-4 text-white" aria-hidden="true" />
              </div>
              <span className="text-lg font-bold text-white">TripSync</span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-8" aria-label="Main navigation">
              <a href="#features" className="text-sm text-navy-300 hover:text-white transition-colors">Features</a>
              <a href="#how-it-works" className="text-sm text-navy-300 hover:text-white transition-colors">How it works</a>
              <a href="#faq" className="text-sm text-navy-300 hover:text-white transition-colors">FAQ</a>
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <Link to="/login" className="text-sm font-medium text-navy-300 hover:text-white px-4 py-2 transition-colors">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary text-sm px-5 py-2">
                Get Started
              </Link>
            </div>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 text-navy-300 hover:text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-navy-700 bg-navy-900 px-4 py-4 space-y-3">
            <a href="#features" className="block text-sm text-navy-300 hover:text-white py-2" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#how-it-works" className="block text-sm text-navy-300 hover:text-white py-2" onClick={() => setMobileMenuOpen(false)}>How it works</a>
            <a href="#faq" className="block text-sm text-navy-300 hover:text-white py-2" onClick={() => setMobileMenuOpen(false)}>FAQ</a>
            <div className="pt-3 border-t border-navy-700 flex flex-col gap-2">
              <Link to="/login" className="btn-secondary text-sm text-center">Sign In</Link>
              <Link to="/register" className="btn-primary text-sm text-center">Get Started Free</Link>
            </div>
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-teal-900 text-white py-24 sm:py-32">
        {/* Background blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-600/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-600/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3" aria-hidden="true" />

        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary-600/20 border border-primary-500/30 px-4 py-1.5 text-sm font-medium text-primary-300 mb-8">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            AI-Powered Collaborative Travel
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-tight">
            Every Journey.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-teal-400">
              Every Memory.
            </span>
            <br />
            Every Expense. In Sync.
          </h1>

          <p className="text-lg sm:text-xl text-navy-300 max-w-2xl mx-auto mb-10">
            The AI-powered platform for families, friends, and groups. Plan smarter, split
            fairly, and remember every moment — together.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 hover:bg-primary-700 px-8 py-3.5 text-base font-semibold text-white transition-colors shadow-lg">
              Get Started Free
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <a href="#features" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-navy-500 hover:border-navy-400 px-8 py-3.5 text-base font-semibold text-navy-200 hover:text-white transition-colors">
              Explore Features
            </a>
          </div>

          {/* Stats bar */}
          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-2xl font-bold text-white">{s.value}</p>
                <p className="text-sm text-navy-400 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-20 sm:py-28 bg-navy-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 mb-4">
              Everything your group trip needs
            </h2>
            <p className="text-navy-600 max-w-xl mx-auto">
              From planning to settling, TripSync covers every part of collaborative travel.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card p-6 hover:shadow-elevated transition-shadow">
                  <div className={cn('inline-flex items-center justify-center h-12 w-12 rounded-xl mb-4', f.color)}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold text-navy-900 text-lg mb-2">{f.title}</h3>
                  <p className="text-navy-600 text-sm leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 mb-4">Up and running in minutes</h2>
            <p className="text-navy-600 max-w-xl mx-auto">Three steps from idea to organised group trip.</p>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="text-center">
                  <div className="relative inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-primary-600 to-teal-600 text-white shadow-lg mb-6">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                    <span className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-navy-900 text-white text-xs font-bold flex items-center justify-center">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-navy-900 mb-3">{s.title}</h3>
                  <p className="text-navy-600 text-sm leading-relaxed">{s.description}</p>
                  {i < steps.length - 1 && (
                    <div className="hidden sm:block absolute top-8 left-full w-full h-px bg-navy-200" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── AI Copilot Showcase ── */}
      <section className="py-20 sm:py-28 bg-gradient-to-br from-navy-900 to-navy-800 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary-600/20 border border-primary-500/30 px-4 py-1.5 text-sm font-medium text-primary-300 mb-6">
                <Zap className="h-4 w-4" aria-hidden="true" />
                AI Travel Copilot
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Your intelligent travel assistant
              </h2>
              <p className="text-navy-300 mb-8 leading-relaxed">
                Describe your trip in natural language. The AI understands your group size,
                budget, preferences, and existing expenses to give you genuinely useful advice —
                not generic suggestions.
              </p>
              <ul className="space-y-3">
                {[
                  'Generate day-by-day itineraries with cost estimates',
                  'Monitor budget and flag overspending in real time',
                  'Suggest alternatives when plans change',
                  'Extract expenses from receipts via OCR',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-navy-300">
                    <CheckCircle className="h-5 w-5 text-teal-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Mock chat UI */}
            <div className="bg-navy-800 rounded-2xl border border-navy-700 p-4 space-y-3">
              {[
                {
                  role: 'user',
                  text: 'We\'re 6 people going to Darjeeling for 4 days. Budget ₹40,000. We prefer scenic spots and local food.',
                },
                {
                  role: 'assistant',
                  text: 'Here\'s a 4-day Darjeeling itinerary for 6 people within ₹40,000:\n\nDay 1: Tiger Hill sunrise (₹300/person) → Batasia Loop → Himalayan Railway joy ride (₹600/person)\nDay 2: Tea Garden tour → Peace Pagoda trek → Local thali dinner (est. ₹800/person)\n\nEstimated total: ₹38,400 — ₹1,600 buffer remaining.',
                },
                {
                  role: 'user',
                  text: 'We\'ve spent 70% of the food budget with 2 days left. What should we do?',
                },
                {
                  role: 'assistant',
                  text: 'You have ₹2,100 remaining for food across 2 days for 6 people — ₹175/person/day. Switching to local dhabas and street momos (₹80–120/plate) will keep you well within budget and is actually the more authentic experience!',
                },
              ].map((msg, i) => (
                <div key={i} className={cn('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  {msg.role === 'assistant' && (
                    <div className="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0">
                      <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />
                    </div>
                  )}
                  <div className={cn(
                    'max-w-xs rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white rounded-br-sm'
                      : 'bg-navy-700 text-navy-100 rounded-bl-sm',
                  )}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Expense Splitting Demo ── */}
      <section className="py-20 sm:py-28 bg-navy-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Demo card */}
            <div className="card p-6 shadow-elevated order-2 lg:order-1">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">Expense</p>
                  <h3 className="text-xl font-bold text-navy-900 mt-1">Hotel Stay — Darjeeling</h3>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-navy-900">₹12,000</p>
                  <p className="text-xs text-navy-500">Mixed split</p>
                </div>
              </div>

              <p className="text-sm font-semibold text-navy-700 mb-3">Split breakdown</p>
              {[
                { label: 'Sharma Family (3 members)', amount: 6000, pct: 50, color: 'bg-primary-500' },
                { label: 'Gupta Family (2 members)', amount: 4000, pct: 33, color: 'bg-teal-500' },
                { label: 'Rahul (individual)', amount: 2000, pct: 17, color: 'bg-purple-500' },
              ].map((row) => (
                <div key={row.label} className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-navy-700 font-medium">{row.label}</span>
                    <span className="font-semibold text-navy-900">₹{row.amount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="h-2 bg-navy-200 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full', row.color)} style={{ width: `${row.pct}%` }} />
                  </div>
                  <p className="text-xs text-navy-500 mt-0.5">{row.pct}% of total</p>
                </div>
              ))}

              <div className="mt-4 pt-4 border-t border-navy-200 flex items-center justify-between text-sm">
                <span className="text-navy-600">Total allocated</span>
                <span className="font-bold text-green-600">₹12,000 ✓ Exact match</span>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 mb-4">
                Splitting made simple, however complex your group
              </h2>
              <p className="text-navy-600 mb-8 leading-relaxed">
                Mix families and individuals in a single expense. Assign amounts, percentages,
                or weights. TripSync distributes remainders precisely using integer arithmetic
                in paise — no rounding errors, ever.
              </p>
              <div className="grid grid-cols-2 gap-4">
                {['Equal (individual)', 'Equal (family)', 'Custom amounts', 'Percentage', 'Weighted', 'Family size', 'Selected only', 'Mixed'].map((m) => (
                  <div key={m} className="flex items-center gap-2 text-sm text-navy-700">
                    <CheckCircle className="h-4 w-4 text-primary-600 flex-shrink-0" aria-hidden="true" />
                    {m}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 mb-4">Loved by travellers</h2>
            <p className="text-navy-600">From Goa to Manali, groups use TripSync to stay in sync.</p>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.name} className="card p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className={cn('h-12 w-12 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0', t.color)}>
                    {t.avatar}
                  </div>
                  <div>
                    <p className="font-semibold text-navy-900">{t.name}</p>
                    <p className="text-xs text-navy-500">{t.role}</p>
                  </div>
                </div>
                <div className="flex gap-0.5 mb-3">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="h-4 w-4 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                  ))}
                </div>
                <p className="text-sm text-navy-600 leading-relaxed">"{t.text}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="py-20 sm:py-28 bg-navy-50">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 mb-4">Frequently asked questions</h2>
            <p className="text-navy-600">Everything you need to know before getting started.</p>
          </div>
          <div className="space-y-3">
            {faqs.map((f) => <FaqItem key={f.q} {...f} />)}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 bg-gradient-to-br from-primary-600 to-teal-700 text-white text-center">
        <div className="mx-auto max-w-2xl px-4">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to plan your next trip?</h2>
          <p className="text-primary-100 mb-8">Free to start. No credit card required.</p>
          <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-white text-primary-700 font-semibold px-8 py-3.5 hover:bg-primary-50 transition-colors shadow-lg">
            Create Free Account
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-navy-900 text-navy-400 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
                <MapPin className="h-4 w-4 text-white" aria-hidden="true" />
              </div>
              <span className="font-bold text-white">TripSync</span>
            </div>
            <nav className="flex flex-wrap items-center gap-6 text-sm" aria-label="Footer">
              <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
              <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            </nav>
            <p className="text-sm">© {new Date().getFullYear()} TripSync. All rights reserved.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}
