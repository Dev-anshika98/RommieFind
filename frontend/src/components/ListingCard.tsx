'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  MapPin, Heart, Calendar, Users, BadgeCheck,
  Sparkles, IndianRupee, Home,
} from 'lucide-react';
import { listingsApi } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { format } from 'date-fns';

interface ListingCardProps {
  listing: {
    id: string;
    title: string;
    description: string;
    propertyType: string;
    rent: number;
    city: string;
    area: string;
    furnished: boolean;
    preferredGender: string;
    amenities: string[];
    photos: string[];
    availableFrom: string;
    isAvailable: boolean;
    views: number;
    aiGenerated?: boolean;
    safetyScore?: number;
    isSaved?: boolean;
    user: {
      id: string;
      name: string;
      avatar?: string;
      isVerified: boolean;
    };
    _count?: { savedBy: number };
  };
}

const PROPERTY_TYPE_CONFIG = {
  PG: { label: 'PG / Hostel', color: 'bg-blue-600 text-white' },
  FLAT: { label: 'Flat / Apt', color: 'bg-green-600 text-white' },
  COLIVING: { label: 'Co-living', color: 'bg-purple-600 text-white' },
};

export default function ListingCard({ listing }: ListingCardProps) {
  const currentUser = getUser();
  const [isSaved, setIsSaved] = useState(listing.isSaved || false);
  const [savingLoading, setSavingLoading] = useState(false);

  const typeConfig = PROPERTY_TYPE_CONFIG[listing.propertyType as keyof typeof PROPERTY_TYPE_CONFIG] || PROPERTY_TYPE_CONFIG.FLAT;

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!currentUser) {
      toast.error('Login to save listings');
      return;
    }
    setSavingLoading(true);
    try {
      const res = await listingsApi.save(listing.id);
      setIsSaved(res.data.saved);
      toast.success(res.data.message);
    } catch {
      toast.error('Failed to save');
    } finally {
      setSavingLoading(false);
    }
  };

  const placeholderImage = `https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=400&q=80`;
  const coverPhoto = listing.photos?.[0] || placeholderImage;

  return (
    <Link href={`/listings/${listing.id}`} className="group">
      <div className="card hover:shadow-md transition-all duration-200 group-hover:-translate-y-0.5">
        {/* Cover Image */}
        <div className="relative h-48 bg-gray-200 overflow-hidden">
          <img
            src={coverPhoto}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).src = placeholderImage;
            }}
          />

          {/* Badges */}
          <div className="absolute top-2 left-2 flex gap-1">
            <span className={`badge text-xs font-semibold ${typeConfig.color}`}>
              {typeConfig.label}
            </span>
            {listing.furnished && (
              <span className="badge bg-amber-100 text-amber-800 text-xs">Furnished</span>
            )}
          </div>

          {listing.aiGenerated && (
            <div className="absolute top-2 right-2">
              <span className="badge bg-white/90 text-purple-700 text-xs flex items-center gap-1 shadow-sm">
                <Sparkles className="w-3 h-3" />
                AI
              </span>
            </div>
          )}

          {/* Safety Score */}
          {listing.safetyScore !== undefined && listing.safetyScore !== null && (
            <div className="absolute bottom-2 left-2">
              <span className={`badge text-xs ${
                listing.safetyScore >= 80 ? 'bg-green-100 text-green-700' :
                listing.safetyScore >= 60 ? 'bg-amber-100 text-amber-700' :
                'bg-red-100 text-red-700'
              }`}>
                🛡️ {listing.safetyScore}% Safe
              </span>
            </div>
          )}

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={savingLoading}
            className="absolute bottom-2 right-2 w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow transition-all"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                isSaved ? 'fill-red-500 text-red-500' : 'text-gray-500'
              }`}
            />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Title */}
          <h3 className="font-semibold text-gray-900 text-sm leading-tight mb-1 line-clamp-2 group-hover:text-primary-700 transition-colors">
            {listing.title}
          </h3>

          {/* Location */}
          <div className="flex items-center gap-1 text-gray-500 mb-2">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="text-xs truncate">{listing.area}, {listing.city}</span>
          </div>

          {/* Rent */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-baseline gap-0.5">
              <span className="text-xl font-bold text-primary-700">₹{listing.rent.toLocaleString()}</span>
              <span className="text-xs text-gray-400">/mo</span>
            </div>
            {listing.preferredGender !== 'ANY' && (
              <span className={`badge text-xs ${listing.preferredGender === 'FEMALE' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'}`}>
                {listing.preferredGender === 'FEMALE' ? '👩 Girls' : '👨 Boys'}
              </span>
            )}
          </div>

          {/* Meta row */}
          <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-100">
            <div className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {new Date(listing.availableFrom) <= new Date()
                  ? 'Available now'
                  : `From ${format(new Date(listing.availableFrom), 'MMM d')}`}
              </span>
            </div>

            {/* Host */}
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 rounded-full bg-gray-200 overflow-hidden">
                {listing.user.avatar ? (
                  <img src={listing.user.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-primary-100 flex items-center justify-center text-primary-600 text-xs font-bold">
                    {listing.user.name[0]}
                  </div>
                )}
              </div>
              <span className="max-w-16 truncate">{listing.user.name.split(' ')[0]}</span>
              {listing.user.isVerified && (
                <BadgeCheck className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
              )}
            </div>
          </div>

          {/* Amenities preview */}
          {listing.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {listing.amenities.slice(0, 3).map((a) => (
                <span key={a} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded">
                  {a}
                </span>
              ))}
              {listing.amenities.length > 3 && (
                <span className="text-gray-400 text-xs">+{listing.amenities.length - 3}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
