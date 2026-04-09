'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Loader2, ChevronRight, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { usersApi } from '@/lib/api';

const STEPS = ['Basic Info', 'Budget & Location', 'Lifestyle', 'Preferences'];

const CITIES = ['Mumbai', 'Bangalore', 'Pune', 'Delhi', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat'];
const OCCUPATIONS = ['Student', 'Working Professional', 'Freelancer', 'Business Owner', 'Other'];
const INTERESTS = ['Fitness', 'Cooking', 'Gaming', 'Music', 'Reading', 'Movies', 'Travel', 'Yoga', 'Sports', 'Art', 'Photography', 'Dancing'];
const LANGUAGES = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Marathi', 'Gujarati', 'Punjabi'];
const STAY_DURATIONS = ['1-3 months', '3-6 months', '6-12 months', '1+ year', 'Flexible'];

export default function ProfileSetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const [form, setForm] = useState({
    age: '',
    gender: 'ANY',
    occupation: '',
    bio: '',
    budgetMin: '',
    budgetMax: '',
    preferredCity: '',
    preferredAreas: [] as string[],
    moveInDate: '',
    stayDuration: 'Flexible',
    sleepSchedule: '',
    cleanlinessLevel: 3,
    noiseTolerance: 3,
    smokingAllowed: false,
    petsAllowed: false,
    guestsAllowed: true,
    workFromHome: false,
    interests: [] as string[],
    languages: [] as string[],
    dealBreakers: [] as string[],
    dealBreakerInput: '',
  });

  const update = (field: string, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const toggleArrayItem = (field: keyof typeof form, item: string) => {
    const arr = form[field] as string[];
    update(field, arr.includes(item) ? arr.filter((i) => i !== item) : [...arr, item]);
  };

  const addDealBreaker = () => {
    if (form.dealBreakerInput.trim()) {
      update('dealBreakers', [...form.dealBreakers, form.dealBreakerInput.trim()]);
      update('dealBreakerInput', '');
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      await usersApi.updateProfile({
        age: form.age ? parseInt(form.age) : undefined,
        gender: form.gender,
        occupation: form.occupation,
        bio: form.bio,
        budgetMin: form.budgetMin ? parseInt(form.budgetMin) : undefined,
        budgetMax: form.budgetMax ? parseInt(form.budgetMax) : undefined,
        preferredCity: form.preferredCity,
        preferredAreas: form.preferredAreas,
        moveInDate: form.moveInDate || undefined,
        stayDuration: form.stayDuration,
        sleepSchedule: form.sleepSchedule,
        cleanlinessLevel: form.cleanlinessLevel,
        noiseTolerance: form.noiseTolerance,
        smokingAllowed: form.smokingAllowed,
        petsAllowed: form.petsAllowed,
        guestsAllowed: form.guestsAllowed,
        workFromHome: form.workFromHome,
        interests: form.interests,
        languages: form.languages,
        dealBreakers: form.dealBreakers,
      });
      toast.success('Profile set up! Finding your matches...');
      router.push('/matches');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setIsLoading(false);
    }
  };

  const ScaleInput = ({ label, field, min = 1, max = 5 }: { label: string; field: string; min?: number; max?: number }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <div className="flex gap-2">
        {Array.from({ length: max - min + 1 }, (_, i) => i + min).map((val) => (
          <button
            key={val}
            type="button"
            onClick={() => update(field, val)}
            className={`w-10 h-10 rounded-lg font-medium text-sm transition-colors ${
              (form as any)[field] === val
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {val}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-gray-400 mt-1">
        <span>Low</span>
        <span>High</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Set Up Your Profile</h1>
          <p className="text-gray-500 mt-2">Help us find your perfect roommate match</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-between mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 ${
                  i < step ? 'bg-green-500 text-white' : i === step ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}
              >
                {i < step ? <CheckCircle2 className="w-5 h-5" /> : i + 1}
              </div>
              <div className={`text-xs mt-1 ml-1 hidden sm:block ${i === step ? 'text-primary-600 font-medium' : 'text-gray-400'}`}>
                {s}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${i < step ? 'bg-green-500' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        <div className="card p-8">
          {/* Step 0: Basic Info */}
          {step === 0 && (
            <div className="space-y-5 animate-fade-in">
              <h2 className="text-xl font-semibold text-gray-900">Tell us about yourself</h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                  <input
                    type="number"
                    placeholder="25"
                    className="input-field"
                    value={form.age}
                    onChange={(e) => update('age', e.target.value)}
                    min={18}
                    max={100}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                  <select className="input-field" value={form.gender} onChange={(e) => update('gender', e.target.value)}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="ANY">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
                <select className="input-field" value={form.occupation} onChange={(e) => update('occupation', e.target.value)}>
                  <option value="">Select occupation</option>
                  {OCCUPATIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">About You</label>
                <textarea
                  placeholder="Tell potential roommates about yourself..."
                  className="input-field h-24 resize-none"
                  value={form.bio}
                  onChange={(e) => update('bio', e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Languages</label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleArrayItem('languages', lang)}
                      className={`px-3 py-1 rounded-full text-sm transition-colors ${
                        form.languages.includes(lang)
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Budget & Location */}
          {step === 1 && (
            <div className="space-y-5 animate-fade-in">
              <h2 className="text-xl font-semibold text-gray-900">Budget & Location</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Preferred City</label>
                <select className="input-field" value={form.preferredCity} onChange={(e) => update('preferredCity', e.target.value)}>
                  <option value="">Select city</option>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Budget (₹/month)</label>
                  <input
                    type="number"
                    placeholder="5000"
                    className="input-field"
                    value={form.budgetMin}
                    onChange={(e) => update('budgetMin', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Budget (₹/month)</label>
                  <input
                    type="number"
                    placeholder="15000"
                    className="input-field"
                    value={form.budgetMax}
                    onChange={(e) => update('budgetMax', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Available From</label>
                <input
                  type="date"
                  className="input-field"
                  value={form.moveInDate}
                  onChange={(e) => update('moveInDate', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Expected Stay Duration</label>
                <div className="flex flex-wrap gap-2">
                  {STAY_DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => update('stayDuration', d)}
                      className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                        form.stayDuration === d
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Lifestyle */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <h2 className="text-xl font-semibold text-gray-900">Your Lifestyle</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sleep Schedule</label>
                <div className="flex gap-3">
                  {[{ val: 'early_bird', label: '🌅 Early Bird' }, { val: 'night_owl', label: '🦉 Night Owl' }, { val: 'flexible', label: '😴 Flexible' }].map(({ val, label }) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => update('sleepSchedule', val)}
                      className={`flex-1 py-3 rounded-lg text-sm font-medium transition-colors ${
                        form.sleepSchedule === val
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <ScaleInput label="Cleanliness Level" field="cleanlinessLevel" />
              <ScaleInput label="Noise Tolerance" field="noiseTolerance" />

              <div className="grid grid-cols-2 gap-3">
                {[
                  { field: 'smokingAllowed', label: '🚬 OK with smoking' },
                  { field: 'petsAllowed', label: '🐾 OK with pets' },
                  { field: 'guestsAllowed', label: '👥 OK with guests' },
                  { field: 'workFromHome', label: '💻 Work from home' },
                ].map(({ field, label }) => (
                  <button
                    key={field}
                    type="button"
                    onClick={() => update(field, !(form as any)[field])}
                    className={`py-3 px-4 rounded-lg text-sm font-medium text-left transition-colors ${
                      (form as any)[field]
                        ? 'bg-primary-50 text-primary-700 border-2 border-primary-300'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Interests & Deal Breakers */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <h2 className="text-xl font-semibold text-gray-900">Interests & Deal Breakers</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Interests</label>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((interest) => (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleArrayItem('interests', interest)}
                      className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                        form.interests.includes(interest)
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Deal Breakers</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. Loud parties, smoking indoors..."
                    className="input-field flex-1"
                    value={form.dealBreakerInput}
                    onChange={(e) => update('dealBreakerInput', e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addDealBreaker()}
                  />
                  <button type="button" onClick={addDealBreaker} className="btn-primary px-4">Add</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.dealBreakers.map((db) => (
                    <span key={db} className="badge-red flex items-center gap-1">
                      {db}
                      <button
                        type="button"
                        onClick={() => update('dealBreakers', form.dealBreakers.filter((d) => d !== db))}
                        className="ml-1 hover:text-red-900"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              disabled={step === 0}
              className="btn-secondary flex items-center gap-2 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="btn-primary flex items-center gap-2"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                className="btn-primary flex items-center gap-2 px-8"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {isLoading ? 'Saving...' : 'Complete Profile'}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-gray-400 text-sm mt-4">
          You can update your profile anytime from dashboard
        </p>
      </div>
    </div>
  );
}
