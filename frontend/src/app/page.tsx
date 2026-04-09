'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search, MapPin, Home, Users, Shield, Sparkles, Star,
  ArrowRight, Building2, CheckCircle2, Zap, MessageSquare,
} from 'lucide-react';

const CITIES = ['Mumbai', 'Bangalore', 'Pune', 'Delhi', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad'];
const PROPERTY_TYPES = ['Any', 'PG', 'Flat', 'Co-living'];

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI Compatibility Matching',
    description: 'Get a detailed 0-100 compatibility score based on lifestyle, budget, habits, and preferences.',
    color: 'text-purple-600',
    bg: 'bg-purple-50',
  },
  {
    icon: MessageSquare,
    title: 'AI Chat Assistant',
    description: 'RoomieBot guides you through finding the perfect roommate, available 24/7.',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
  },
  {
    icon: Zap,
    title: 'Smart Listing Generator',
    description: 'AI writes a compelling listing description from your basic details in seconds.',
    color: 'text-orange-600',
    bg: 'bg-orange-50',
  },
  {
    icon: Shield,
    title: 'Safety Analysis',
    description: 'AI scans listings and profiles for red flags, giving you trust scores before you connect.',
    color: 'text-green-600',
    bg: 'bg-green-50',
  },
];

const STATS = [
  { value: '50K+', label: 'Active Listings' },
  { value: '2L+', label: 'Happy Roommates' },
  { value: '30+', label: 'Cities' },
  { value: '95%', label: 'Match Satisfaction' },
];

const TESTIMONIALS = [
  {
    name: 'Priya Sharma',
    city: 'Bangalore',
    avatar: 'PS',
    text: 'Found my perfect flatmate in just 3 days! The AI compatibility score was spot on — we have the same sleep schedule and cleanliness standards.',
    rating: 5,
  },
  {
    name: 'Rohit Verma',
    city: 'Mumbai',
    avatar: 'RV',
    text: 'The safety analysis feature saved me from a suspicious listing. RoomieAI caught red flags I would have missed. Totally worth it!',
    rating: 5,
  },
  {
    name: 'Ananya Iyer',
    city: 'Pune',
    avatar: 'AI',
    text: 'Used the AI to write my listing and got 10x more inquiries than my previous manually written one. The AI just gets what renters want to hear.',
    rating: 5,
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [city, setCity] = useState('');
  const [type, setType] = useState('Any');
  const [maxRent, setMaxRent] = useState('');

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (type && type !== 'Any') params.set('propertyType', type.toUpperCase());
    if (maxRent) params.set('maxRent', maxRent);
    router.push(`/listings?${params.toString()}`);
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-700 via-primary-600 to-accent-600 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-32">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              AI-Powered Roommate Matching
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight">
              Find Your Perfect
              <span className="block text-accent-300">Roommate</span>
            </h1>
            <p className="text-xl text-primary-100 mb-10 max-w-2xl mx-auto">
              India's smartest roommate finder. AI matches you with compatible flatmates for PGs, flats, and co-living spaces — based on your lifestyle, habits, and budget.
            </p>

            {/* Search Bar */}
            <div className="bg-white rounded-2xl p-2 shadow-2xl max-w-3xl mx-auto">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 flex items-center gap-2 px-3">
                  <MapPin className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  <select
                    className="flex-1 text-gray-700 text-sm bg-transparent outline-none py-3"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    <option value="">Select City</option>
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 px-3 border-l border-gray-200">
                  <Building2 className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  <select
                    className="text-gray-700 text-sm bg-transparent outline-none py-3"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  >
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 px-3 border-l border-gray-200">
                  <span className="text-gray-400 text-sm flex-shrink-0">Max ₹</span>
                  <input
                    type="number"
                    placeholder="Budget"
                    className="w-24 text-gray-700 text-sm bg-transparent outline-none py-3"
                    value={maxRent}
                    onChange={(e) => setMaxRent(e.target.value)}
                  />
                </div>
                <button
                  onClick={handleSearch}
                  className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors"
                >
                  <Search className="w-5 h-5" />
                  Search
                </button>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-4 mt-6 text-primary-100 text-sm">
              {['Mumbai', 'Bangalore', 'Pune', 'Delhi', 'Hyderabad'].map((c) => (
                <button
                  key={c}
                  onClick={() => { setCity(c); }}
                  className="hover:text-white hover:underline transition-colors"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 80L1440 80L1440 40C1200 80 960 0 720 20C480 40 240 80 0 40L0 80Z" fill="#f9fafb" />
          </svg>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-extrabold text-primary-600">{stat.value}</div>
                <div className="text-gray-500 text-sm mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">How RoomieAI Works</h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              From profile to matched roommate in minutes.
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: '01', icon: Users, title: 'Create Your Profile', desc: 'Tell us about your lifestyle, habits, budget, and what you need in a roommate.' },
              { step: '02', icon: Search, title: 'Browse Listings', desc: 'Explore verified PG, flat, and co-living listings in your city with powerful filters.' },
              { step: '03', icon: Sparkles, title: 'Get AI Matches', desc: 'Our AI calculates compatibility scores and surfaces your best-matched potential roommates.' },
              { step: '04', icon: Home, title: 'Move In!', desc: 'Connect via in-app chat, schedule a visit, and seal the deal. Welcome home!' },
            ].map(({ step, icon: Icon, title, desc }) => (
              <div key={step} className="relative text-center">
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-6 h-6 text-primary-600" />
                </div>
                <div className="text-xs font-bold text-primary-400 mb-2">{step}</div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Features */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-primary-50 text-primary-700 px-4 py-2 rounded-full text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              Powered by GPT-4
            </div>
            <h2 className="text-4xl font-bold text-gray-900 mb-4">AI Features That Set Us Apart</h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              Not just a listings board — an intelligent platform that works for you.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map(({ icon: Icon, title, description, color, bg }) => (
              <div key={title} className="card p-6 hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center mb-4`}>
                  <Icon className={`w-6 h-6 ${color}`} />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Loved by Renters Across India</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="card p-6">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-gray-600 text-sm mb-4 italic">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-sm">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 text-sm">{t.name}</div>
                    <div className="text-gray-400 text-xs">{t.city}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-accent-600 text-white">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Find Your Perfect Roommate?</h2>
          <p className="text-primary-100 text-lg mb-8">
            Join 2 lakh+ people who found their ideal living situation with RoomieAI.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/auth/signup"
              className="bg-white text-primary-700 hover:bg-primary-50 font-semibold px-8 py-4 rounded-xl transition-colors flex items-center gap-2 justify-center"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/listings"
              className="bg-primary-700 hover:bg-primary-800 text-white font-semibold px-8 py-4 rounded-xl border border-primary-500 transition-colors"
            >
              Browse Listings
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2 text-white font-bold text-xl">
              <Home className="w-6 h-6 text-primary-400" />
              RoomieAI
            </div>
            <div className="flex gap-6 text-sm">
              <Link href="/listings" className="hover:text-white transition-colors">Listings</Link>
              <Link href="/auth/signup" className="hover:text-white transition-colors">Sign Up</Link>
              <Link href="/auth/login" className="hover:text-white transition-colors">Login</Link>
            </div>
            <div className="text-sm">
              © 2024 RoomieAI. Made with ❤️ in India.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
