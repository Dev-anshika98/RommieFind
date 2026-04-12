'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, Filter, SlidersHorizontal, MapPin, X, Loader2 } from 'lucide-react';
import { listingsApi } from '@/lib/api';
import ListingCard from '@/components/ListingCard';

const CITIES = ['Mumbai', 'Bangalore', 'Pune', 'Delhi', 'Hyderabad', 'Chennai', 'Kolkata'];
const PROPERTY_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'PG', label: 'PG / Hostel' },
  { value: 'FLAT', label: 'Flat / Apartment' },
  { value: 'COLIVING', label: 'Co-living' },
];

const RENT_RANGES = [
  { label: 'Any', min: '', max: '' },
  { label: 'Under ₹5k', min: '', max: '5000' },
  { label: '₹5k–10k', min: '5000', max: '10000' },
  { label: '₹10k–20k', min: '10000', max: '20000' },
  { label: '₹20k+', min: '20000', max: '' },
];

function ListingsContent() {
  const searchParams = useSearchParams();
  const [listings, setListings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [filters, setFilters] = useState({
    city: searchParams.get('city') || '',
    propertyType: searchParams.get('propertyType') || '',
    minRent: '',
    maxRent: searchParams.get('maxRent') || '',
    furnished: '',
    preferredGender: '',
    search: searchParams.get('search') || '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  });

  const fetchListings = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, any> = {};
      if (filters.city) params.city = filters.city;
      if (filters.propertyType) params.propertyType = filters.propertyType;
      if (filters.minRent) params.minRent = filters.minRent;
      if (filters.maxRent) params.maxRent = filters.maxRent;
      if (filters.furnished === 'true') params.furnished = true;
      if (filters.preferredGender) params.preferredGender = filters.preferredGender;
      if (filters.search) params.search = filters.search;
      params.sortBy = filters.sortBy;
      params.sortOrder = filters.sortOrder;
      params.page = filters.page;
      params.limit = 12;

      const res = await listingsApi.getAll(params);
      setListings(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const updateFilter = (key: string, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      city: '', propertyType: '', minRent: '', maxRent: '',
      furnished: '', preferredGender: '', search: '',
      sortBy: 'createdAt', sortOrder: 'desc', page: 1,
    });
  };

  const activeFilterCount = [
    filters.city, filters.propertyType, filters.minRent,
    filters.maxRent, filters.furnished, filters.preferredGender,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-16 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex gap-3 items-center">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by city, area, or keywords..."
                className="input-field pl-9"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
              />
            </div>

            {/* City quick filter */}
            <select
              className="input-field w-40"
              value={filters.city}
              onChange={(e) => updateFilter('city', e.target.value)}
            >
              <option value="">All Cities</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            {/* Type filter */}
            <select
              className="input-field w-40"
              value={filters.propertyType}
              onChange={(e) => updateFilter('propertyType', e.target.value)}
            >
              {PROPERTY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>

            {/* More Filters */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-secondary flex items-center gap-2 relative ${activeFilterCount > 0 ? 'border-primary-400' : ''}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-primary-600 text-white rounded-full text-xs flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Expanded filters */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100 animate-fade-in">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Rent Range</label>
                  <div className="flex gap-1 flex-wrap">
                    {RENT_RANGES.map((r) => (
                      <button
                        key={r.label}
                        onClick={() => { updateFilter('minRent', r.min); updateFilter('maxRent', r.max); }}
                        className={`px-2 py-1 rounded text-xs transition-colors ${
                          filters.minRent === r.min && filters.maxRent === r.max
                            ? 'bg-primary-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Furnished</label>
                  <div className="flex gap-1">
                    {[{ val: '', label: 'Any' }, { val: 'true', label: 'Yes' }].map((o) => (
                      <button
                        key={o.label}
                        onClick={() => updateFilter('furnished', o.val)}
                        className={`px-3 py-1 rounded text-xs transition-colors ${
                          filters.furnished === o.val ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Preferred For</label>
                  <div className="flex gap-1">
                    {[{ val: '', label: 'Any' }, { val: 'MALE', label: 'Male' }, { val: 'FEMALE', label: 'Female' }].map((o) => (
                      <button
                        key={o.label}
                        onClick={() => updateFilter('preferredGender', o.val)}
                        className={`px-3 py-1 rounded text-xs transition-colors ${
                          filters.preferredGender === o.val ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Sort By</label>
                  <select
                    className="input-field text-xs py-1"
                    value={`${filters.sortBy}_${filters.sortOrder}`}
                    onChange={(e) => {
                      const [by, order] = e.target.value.split('_');
                      updateFilter('sortBy', by);
                      updateFilter('sortOrder', order);
                    }}
                  >
                    <option value="createdAt_desc">Newest First</option>
                    <option value="rent_asc">Rent: Low to High</option>
                    <option value="rent_desc">Rent: High to Low</option>
                    <option value="views_desc">Most Viewed</option>
                  </select>
                </div>
              </div>

              {activeFilterCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="mt-3 text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
                >
                  <X className="w-4 h-4" /> Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-gray-600 text-sm">
              {isLoading ? 'Loading...' : (
                <>
                  <span className="font-semibold text-gray-900">{pagination.total}</span> listings found
                  {filters.city && <span> in <span className="text-primary-600">{filters.city}</span></span>}
                </>
              )}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="skeleton h-48 w-full" />
                <div className="p-4 space-y-3">
                  <div className="skeleton h-4 w-3/4" />
                  <div className="skeleton h-3 w-1/2" />
                  <div className="skeleton h-6 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-20">
            <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No listings found</h3>
            <p className="text-gray-500">Try adjusting your filters or search for a different city</p>
            <button onClick={clearFilters} className="btn-primary mt-4">Clear Filters</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">
                <button
                  onClick={() => updateFilter('page', filters.page - 1)}
                  disabled={filters.page <= 1}
                  className="btn-secondary px-4 py-2 disabled:opacity-30"
                >
                  Previous
                </button>
                <span className="text-gray-600 text-sm">
                  Page {filters.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => updateFilter('page', filters.page + 1)}
                  disabled={filters.page >= pagination.totalPages}
                  className="btn-secondary px-4 py-2 disabled:opacity-30"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense>
      <ListingsContent />
    </Suspense>
  );
}
