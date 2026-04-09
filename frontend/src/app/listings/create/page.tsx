'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Sparkles, Loader2, Plus, X, ChevronRight, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { listingsApi, aiApi } from '@/lib/api';

const CITIES = ['Mumbai', 'Bangalore', 'Pune', 'Delhi', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad'];
const COMMON_AMENITIES = ['WiFi', 'AC', 'Washing Machine', 'Kitchen', 'Gym', 'Parking', 'TV', 'Geyser', 'Fridge', 'Lift', 'Security', 'Power Backup'];
const COMMON_RULES = ['No smoking', 'No pets', 'No loud music after 10pm', 'Guests allowed with prior notice', 'Vegetarian only kitchen'];

export default function CreateListingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    propertyType: 'FLAT',
    rent: '',
    deposit: '',
    city: '',
    area: '',
    address: '',
    pincode: '',
    totalRooms: '',
    availableRooms: '1',
    furnished: false,
    preferredGender: 'ANY',
    occupationPref: '',
    amenities: [] as string[],
    rules: [] as string[],
    photos: [] as string[],
    availableFrom: '',
    photoInput: '',
    ruleInput: '',
  });

  const update = (field: string, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const toggleAmenity = (a: string) => {
    const arr = form.amenities;
    update('amenities', arr.includes(a) ? arr.filter((x) => x !== a) : [...arr, a]);
  };

  const addRule = () => {
    if (form.ruleInput.trim()) {
      update('rules', [...form.rules, form.ruleInput.trim()]);
      update('ruleInput', '');
    }
  };

  const addPhoto = () => {
    if (form.photoInput.trim()) {
      update('photos', [...form.photos, form.photoInput.trim()]);
      update('photoInput', '');
    }
  };

  const generateWithAI = async () => {
    if (!form.propertyType || !form.city || !form.rent) {
      toast.error('Fill in property type, city, and rent first');
      return;
    }
    setIsGenerating(true);
    try {
      const res = await aiApi.generateListing({
        propertyType: form.propertyType,
        city: form.city,
        area: form.area,
        rent: parseInt(form.rent),
        deposit: form.deposit ? parseInt(form.deposit) : undefined,
        availableRooms: parseInt(form.availableRooms) || 1,
        furnished: form.furnished,
        amenities: form.amenities,
        preferredGender: form.preferredGender,
        rules: form.rules,
        moveInDate: form.availableFrom || new Date().toISOString().split('T')[0],
      });
      const { title, description } = res.data.data;
      update('title', title);
      update('description', description);
      toast.success('AI generated your listing! ✨ Feel free to edit it.');
    } catch {
      toast.error('AI generation failed. Write manually.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title || !form.description || !form.city || !form.rent || !form.availableFrom) {
      toast.error('Please fill all required fields');
      return;
    }
    setIsLoading(true);
    try {
      const res = await listingsApi.create({
        title: form.title,
        description: form.description,
        propertyType: form.propertyType,
        rent: parseInt(form.rent),
        deposit: form.deposit ? parseInt(form.deposit) : undefined,
        city: form.city,
        area: form.area,
        address: form.address,
        pincode: form.pincode,
        totalRooms: form.totalRooms ? parseInt(form.totalRooms) : undefined,
        availableRooms: parseInt(form.availableRooms),
        furnished: form.furnished,
        preferredGender: form.preferredGender,
        occupationPref: form.occupationPref,
        amenities: form.amenities,
        rules: form.rules,
        photos: form.photos,
        availableFrom: form.availableFrom,
      });
      toast.success('Listing created! 🎉');
      router.push(`/listings/${res.data.data.id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create listing');
    } finally {
      setIsLoading(false);
    }
  };

  const STEPS = ['Property Details', 'Location', 'Amenities & Rules', 'Description'];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Post a Listing</h1>
          <p className="text-gray-500 mt-1">Find your ideal roommate</p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center flex-1">
              <div className={`flex items-center gap-1 flex-shrink-0`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${
                  i < step ? 'bg-green-500 text-white' : i === step ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {i < step ? '✓' : i + 1}
                </div>
              </div>
              {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 mx-1 ${i < step ? 'bg-green-400' : 'bg-gray-200'}`} />}
            </div>
          ))}
        </div>

        <div className="card p-8">
          {/* Step 0: Property Details */}
          {step === 0 && (
            <div className="space-y-5 animate-fade-in">
              <h2 className="text-lg font-semibold text-gray-900">Property Details</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Property Type *</label>
                <div className="grid grid-cols-3 gap-2">
                  {['PG', 'FLAT', 'COLIVING'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => update('propertyType', t)}
                      className={`py-3 rounded-lg text-sm font-medium transition-colors ${
                        form.propertyType === t ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {t === 'PG' ? '🏠 PG / Hostel' : t === 'FLAT' ? '🏢 Flat / Apt' : '🌟 Co-living'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Rent (₹) *</label>
                  <input
                    type="number"
                    placeholder="12000"
                    className="input-field"
                    value={form.rent}
                    onChange={(e) => update('rent', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Security Deposit (₹)</label>
                  <input
                    type="number"
                    placeholder="24000"
                    className="input-field"
                    value={form.deposit}
                    onChange={(e) => update('deposit', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Available Rooms</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    value={form.availableRooms}
                    onChange={(e) => update('availableRooms', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Available From *</label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.availableFrom}
                    onChange={(e) => update('availableFrom', e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preferred For</label>
                  <select className="input-field" value={form.preferredGender} onChange={(e) => update('preferredGender', e.target.value)}>
                    <option value="ANY">Any Gender</option>
                    <option value="MALE">Male Only</option>
                    <option value="FEMALE">Female Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Furnished</label>
                  <button
                    type="button"
                    onClick={() => update('furnished', !form.furnished)}
                    className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
                      form.furnished ? 'bg-primary-50 text-primary-700 border-2 border-primary-300' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {form.furnished ? '✅ Yes, Furnished' : 'Not Furnished'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Location */}
          {step === 1 && (
            <div className="space-y-5 animate-fade-in">
              <h2 className="text-lg font-semibold text-gray-900">Location</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
                <select className="input-field" value={form.city} onChange={(e) => update('city', e.target.value)}>
                  <option value="">Select city</option>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Area / Locality *</label>
                <input
                  type="text"
                  placeholder="e.g. Koramangala, Bandra, Kothrud"
                  className="input-field"
                  value={form.area}
                  onChange={(e) => update('area', e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Address (optional)</label>
                <input
                  type="text"
                  placeholder="Street address (shared only after connection)"
                  className="input-field"
                  value={form.address}
                  onChange={(e) => update('address', e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Add Photos (URLs)</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="https://... (image URL)"
                    className="input-field flex-1"
                    value={form.photoInput}
                    onChange={(e) => update('photoInput', e.target.value)}
                  />
                  <button type="button" onClick={addPhoto} className="btn-secondary px-4">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.photos.map((url, i) => (
                    <div key={i} className="flex items-center gap-1 bg-gray-100 rounded px-2 py-1 text-xs">
                      <span className="max-w-32 truncate">Photo {i + 1}</span>
                      <button onClick={() => update('photos', form.photos.filter((_, j) => j !== i))}>
                        <X className="w-3 h-3 text-gray-500" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Amenities & Rules */}
          {step === 2 && (
            <div className="space-y-5 animate-fade-in">
              <h2 className="text-lg font-semibold text-gray-900">Amenities & Rules</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {COMMON_AMENITIES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAmenity(a)}
                      className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                        form.amenities.includes(a) ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">House Rules</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {COMMON_RULES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        const arr = form.rules;
                        update('rules', arr.includes(r) ? arr.filter((x) => x !== r) : [...arr, r]);
                      }}
                      className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                        form.rules.includes(r) ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add a custom rule..."
                    className="input-field flex-1"
                    value={form.ruleInput}
                    onChange={(e) => update('ruleInput', e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addRule()}
                  />
                  <button type="button" onClick={addRule} className="btn-secondary px-4">Add</button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Title & Description */}
          {step === 3 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Title & Description</h2>
                <button
                  type="button"
                  onClick={generateWithAI}
                  disabled={isGenerating}
                  className="btn-primary flex items-center gap-2 text-sm py-2"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {isGenerating ? 'Generating...' : 'Generate with AI ✨'}
                </button>
              </div>

              {!form.title && !form.description && (
                <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                  <p className="text-purple-700 text-sm">
                    ✨ <strong>Tip:</strong> Click "Generate with AI" to automatically create a compelling title and description based on your listing details!
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Spacious 2BHK near Metro, Fully Furnished, Couple/Working Prof"
                  className="input-field"
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                  maxLength={100}
                />
                <p className="text-xs text-gray-400 mt-1">{form.title.length}/100</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                <textarea
                  placeholder="Describe your space, the neighborhood, what kind of roommate you're looking for..."
                  className="input-field h-40 resize-none"
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">{form.description.length} chars (min 50)</p>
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
                {isLoading ? 'Publishing...' : 'Publish Listing'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
