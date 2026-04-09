'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  MapPin, IndianRupee, Calendar, Users, Home, Shield, Sparkles,
  Heart, MessageCircle, Share2, ChevronLeft, ChevronRight,
  CheckCircle2, Wifi, Car, Utensils, Dumbbell, Tv, Wind,
  Loader2, Star, BadgeCheck,
} from 'lucide-react';
import { listingsApi, aiApi, messagesApi } from '@/lib/api';
import { getUser, getAvatarUrl } from '@/lib/auth';
import SafetyBadge from '@/components/SafetyBadge';
import CompatibilityScore from '@/components/CompatibilityScore';

const AMENITY_ICONS: Record<string, any> = {
  WiFi: Wifi, Parking: Car, Kitchen: Utensils, Gym: Dumbbell,
  TV: Tv, AC: Wind, 'Air Conditioning': Wind,
};

export default function ListingDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const currentUser = getUser();

  const [listing, setListing] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [savingLoading, setSavingLoading] = useState(false);
  const [safetyAnalysis, setSafetyAnalysis] = useState<any>(null);
  const [safetyLoading, setSafetyLoading] = useState(false);
  const [compatScore, setCompatScore] = useState<any>(null);
  const [compatLoading, setCompatLoading] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showMessageBox, setShowMessageBox] = useState(false);

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const res = await listingsApi.getOne(id as string);
        setListing(res.data.data);
        setIsSaved(res.data.data.isSaved);
      } catch {
        toast.error('Listing not found');
        router.push('/listings');
      } finally {
        setIsLoading(false);
      }
    };
    fetchListing();
  }, [id, router]);

  const handleSave = async () => {
    if (!currentUser) { router.push('/auth/login'); return; }
    setSavingLoading(true);
    try {
      const res = await listingsApi.save(id as string);
      setIsSaved(res.data.saved);
      toast.success(res.data.message);
    } catch {
      toast.error('Failed to save listing');
    } finally {
      setSavingLoading(false);
    }
  };

  const runSafetyCheck = async () => {
    setSafetyLoading(true);
    try {
      const res = await aiApi.safetyCheck({ type: 'listing', listingId: id as string });
      setSafetyAnalysis(res.data.data);
    } catch {
      toast.error('Safety check failed');
    } finally {
      setSafetyLoading(false);
    }
  };

  const checkCompatibility = async () => {
    if (!currentUser) { router.push('/auth/login'); return; }
    setCompatLoading(true);
    try {
      const res = await aiApi.matchUser(listing.userId);
      setCompatScore(res.data.data);
      toast.success('Compatibility calculated!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Complete your profile first');
    } finally {
      setCompatLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!currentUser) { router.push('/auth/login'); return; }
    if (!messageText.trim()) return;
    setSendingMessage(true);
    try {
      const res = await messagesApi.send({
        receiverId: listing.userId,
        content: messageText,
        listingId: id as string,
      });
      toast.success('Message sent!');
      setMessageText('');
      setShowMessageBox(false);
      router.push(`/messages?conversationId=${res.data.data.conversationId}`);
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (!listing) return null;

  const photos = listing.photos.length > 0
    ? listing.photos
    : ['https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800'];

  const isOwner = currentUser?.id === listing.userId;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back */}
        <Link href="/listings" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 text-sm">
          <ChevronLeft className="w-4 h-4" /> Back to listings
        </Link>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Photo Gallery */}
            <div className="card overflow-hidden">
              <div className="relative h-80 bg-gray-200">
                <img
                  src={photos[activePhoto]}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
                {photos.length > 1 && (
                  <>
                    <button
                      onClick={() => setActivePhoto((p) => (p - 1 + photos.length) % photos.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
                      {photos.map((_: any, i: number) => (
                        <button
                          key={i}
                          onClick={() => setActivePhoto(i)}
                          className={`w-2 h-2 rounded-full transition-colors ${i === activePhoto ? 'bg-white' : 'bg-white/50'}`}
                        />
                      ))}
                    </div>
                  </>
                )}
                <div className="absolute top-3 left-3">
                  <span className={`badge text-xs font-semibold ${
                    listing.propertyType === 'PG' ? 'bg-blue-600 text-white' :
                    listing.propertyType === 'FLAT' ? 'bg-green-600 text-white' :
                    'bg-purple-600 text-white'
                  }`}>
                    {listing.propertyType}
                  </span>
                </div>
                {listing.aiGenerated && (
                  <div className="absolute top-3 right-3">
                    <span className="badge bg-amber-100 text-amber-800 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> AI Generated
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Title & Key Info */}
            <div className="card p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{listing.title}</h1>
                  <div className="flex items-center gap-2 text-gray-500 mt-1">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm">{listing.area}, {listing.city}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary-600">
                    ₹{listing.rent.toLocaleString()}
                    <span className="text-sm font-normal text-gray-500">/mo</span>
                  </div>
                  {listing.deposit && (
                    <div className="text-sm text-gray-500">₹{listing.deposit.toLocaleString()} deposit</div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 py-4 border-y border-gray-100">
                <div className="text-center">
                  <Calendar className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                  <div className="text-sm font-medium text-gray-900">
                    {new Date(listing.availableFrom).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </div>
                  <div className="text-xs text-gray-500">Available From</div>
                </div>
                <div className="text-center">
                  <Users className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                  <div className="text-sm font-medium text-gray-900">{listing.preferredGender}</div>
                  <div className="text-xs text-gray-500">Preferred</div>
                </div>
                <div className="text-center">
                  <Home className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                  <div className="text-sm font-medium text-gray-900">{listing.furnished ? 'Furnished' : 'Unfurnished'}</div>
                  <div className="text-xs text-gray-500">Status</div>
                </div>
              </div>

              <div className="mt-4">
                <h3 className="font-semibold text-gray-900 mb-2">About this place</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{listing.description}</p>
              </div>
            </div>

            {/* Amenities */}
            {listing.amenities.length > 0 && (
              <div className="card p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Amenities</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {listing.amenities.map((amenity: string) => {
                    const Icon = AMENITY_ICONS[amenity] || CheckCircle2;
                    return (
                      <div key={amenity} className="flex items-center gap-2 text-gray-700">
                        <Icon className="w-4 h-4 text-green-500" />
                        <span className="text-sm">{amenity}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Rules */}
            {listing.rules.length > 0 && (
              <div className="card p-6">
                <h3 className="font-semibold text-gray-900 mb-4">House Rules</h3>
                <div className="space-y-2">
                  {listing.rules.map((rule: string) => (
                    <div key={rule} className="flex items-center gap-2 text-gray-600">
                      <div className="w-1.5 h-1.5 bg-primary-400 rounded-full flex-shrink-0" />
                      <span className="text-sm">{rule}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Safety Analysis */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-green-600" />
                  <h3 className="font-semibold text-gray-900">AI Safety Check</h3>
                </div>
                {!safetyAnalysis && (
                  <button
                    onClick={runSafetyCheck}
                    disabled={safetyLoading}
                    className="btn-secondary text-sm flex items-center gap-2"
                  >
                    {safetyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Run Check
                  </button>
                )}
              </div>

              {safetyAnalysis ? (
                <SafetyBadge analysis={safetyAnalysis} />
              ) : (
                <p className="text-gray-500 text-sm">
                  Run an AI safety analysis to check for red flags and get trust indicators for this listing.
                </p>
              )}
            </div>
          </div>

          {/* Right: Sidebar */}
          <div className="space-y-4">
            {/* Host Card */}
            <div className="card p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Posted by</h3>
              <div className="flex items-center gap-3 mb-4">
                <img
                  src={getAvatarUrl(listing.user)}
                  alt={listing.user.name}
                  className="w-12 h-12 rounded-full"
                />
                <div>
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-900">{listing.user.name}</span>
                    {listing.user.isVerified && <BadgeCheck className="w-4 h-4 text-blue-500" />}
                  </div>
                  <div className="text-xs text-gray-500">
                    {listing.user._count?.listings || 0} listing{listing.user._count?.listings !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>

              {listing.user.profile?.bio && (
                <p className="text-gray-600 text-sm mb-4 italic">"{listing.user.profile.bio}"</p>
              )}

              {!isOwner && (
                <div className="space-y-2">
                  {!showMessageBox ? (
                    <button
                      onClick={() => setShowMessageBox(true)}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Message
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <textarea
                        className="input-field h-24 resize-none"
                        placeholder="Hi! I'm interested in this listing..."
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowMessageBox(false)}
                          className="btn-secondary flex-1"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={sendMessage}
                          disabled={sendingMessage || !messageText.trim()}
                          className="btn-primary flex-1 flex items-center justify-center gap-1"
                        >
                          {sendingMessage ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                          Send
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compatibility Check */}
            {!isOwner && (
              <div className="card p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                  <h3 className="font-semibold text-gray-900">Compatibility Check</h3>
                </div>

                {compatScore ? (
                  <CompatibilityScore match={compatScore} />
                ) : (
                  <>
                    <p className="text-gray-500 text-sm mb-4">
                      See how compatible you are with this person as a roommate.
                    </p>
                    <button
                      onClick={checkCompatibility}
                      disabled={compatLoading}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                      {compatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      {compatLoading ? 'Analyzing...' : 'Check Compatibility'}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Quick Actions */}
            <div className="card p-4">
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={savingLoading}
                  className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                    isSaved
                      ? 'bg-red-50 text-red-600 border border-red-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500' : ''}`} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
                <button
                  onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('Link copied!'); }}
                  className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 flex items-center justify-center gap-2 text-sm font-medium"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="card p-4">
              <div className="flex justify-between text-sm text-gray-500">
                <span>{listing.views} views</span>
                <span>{listing._count?.savedBy || 0} saves</span>
                <span>Listed {new Date(listing.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
