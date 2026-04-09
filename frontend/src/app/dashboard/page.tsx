'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Home, PlusCircle, MessageCircle, Sparkles, Users, Heart,
  Eye, BarChart2, Settings, LogOut, Loader2, Trash2, Edit2,
} from 'lucide-react';
import { listingsApi, messagesApi, aiApi } from '@/lib/api';
import { getUser, clearAuth, getAvatarUrl } from '@/lib/auth';

export default function DashboardPage() {
  const router = useRouter();
  const user = getUser();
  const [myListings, setMyListings] = useState<any[]>([]);
  const [conversations, setConversations] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [matchCount, setMatchCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) { router.push('/auth/login'); return; }
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [listingsRes, convsRes, unreadRes, matchesRes] = await Promise.allSettled([
        listingsApi.getMine(),
        messagesApi.getConversations(),
        messagesApi.getUnreadCount(),
        aiApi.getMyMatches(),
      ]);

      if (listingsRes.status === 'fulfilled') setMyListings(listingsRes.value.data.data);
      if (convsRes.status === 'fulfilled') setConversations(convsRes.value.data.data.slice(0, 3));
      if (unreadRes.status === 'fulfilled') setUnreadCount(unreadRes.value.data.data.count);
      if (matchesRes.status === 'fulfilled') setMatchCount(matchesRes.value.data.data.matches?.length || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteListing = async (id: string) => {
    if (!confirm('Delete this listing?')) return;
    setDeletingId(id);
    try {
      await listingsApi.delete(id);
      setMyListings((prev) => prev.filter((l) => l.id !== id));
      toast.success('Listing deleted');
    } catch {
      toast.error('Failed to delete');
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogout = () => {
    clearAuth();
    router.push('/');
    toast.success('Logged out');
  };

  if (!user) return null;

  const stats = [
    { label: 'My Listings', value: myListings.length, icon: Home, color: 'text-blue-600', bg: 'bg-blue-50', href: '#listings' },
    { label: 'Messages', value: unreadCount, icon: MessageCircle, color: 'text-green-600', bg: 'bg-green-50', href: '/messages' },
    { label: 'AI Matches', value: matchCount, icon: Sparkles, color: 'text-purple-600', bg: 'bg-purple-50', href: '/matches' },
    { label: 'Total Views', value: myListings.reduce((sum, l) => sum + l.views, 0), icon: Eye, color: 'text-orange-600', bg: 'bg-orange-50', href: '#listings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <img
              src={getAvatarUrl(user)}
              alt={user.name}
              className="w-14 h-14 rounded-full ring-2 ring-primary-200"
            />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Hey, {user.name.split(' ')[0]}! 👋</h1>
              <p className="text-gray-500 text-sm">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/profile/setup" className="btn-secondary flex items-center gap-2 text-sm">
              <Settings className="w-4 h-4" />
              Edit Profile
            </Link>
            <button onClick={handleLogout} className="btn-secondary flex items-center gap-2 text-sm text-red-600">
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, color, bg, href }) => (
            <Link key={label} href={href} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                {label === 'Messages' && unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold text-gray-900">{isLoading ? '—' : value}</div>
              <div className="text-sm text-gray-500">{label}</div>
            </Link>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* My Listings */}
          <div className="lg:col-span-2 space-y-4" id="listings">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">My Listings</h2>
              <Link href="/listings/create" className="btn-primary flex items-center gap-2 text-sm">
                <PlusCircle className="w-4 h-4" />
                New Listing
              </Link>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="card p-4 animate-pulse">
                    <div className="flex gap-4">
                      <div className="skeleton w-24 h-20 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-4 w-3/4" />
                        <div className="skeleton h-3 w-1/2" />
                        <div className="skeleton h-3 w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : myListings.length === 0 ? (
              <div className="card p-12 text-center">
                <Home className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="font-medium text-gray-700 mb-1">No listings yet</h3>
                <p className="text-gray-500 text-sm mb-4">Post your first listing to find the perfect roommate</p>
                <Link href="/listings/create" className="btn-primary inline-flex items-center gap-2">
                  <PlusCircle className="w-4 h-4" />
                  Create Listing
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {myListings.map((listing) => (
                  <div key={listing.id} className="card p-4">
                    <div className="flex gap-4">
                      <div className="w-24 h-20 rounded-lg bg-gray-200 flex-shrink-0 overflow-hidden">
                        {listing.photos?.[0] ? (
                          <img src={listing.photos[0]} alt={listing.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Home className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium text-gray-900 truncate">{listing.title}</h3>
                            <p className="text-sm text-gray-500">{listing.area}, {listing.city}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-primary-600 font-semibold text-sm">₹{listing.rent.toLocaleString()}/mo</span>
                              <span className={`badge text-xs ${listing.isAvailable ? 'badge-green' : 'badge-red'}`}>
                                {listing.isAvailable ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Link href={`/listings/${listing.id}`} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                              <Eye className="w-4 h-4" />
                            </Link>
                            <Link href={`/listings/${listing.id}/edit`} className="p-2 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50">
                              <Edit2 className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={() => deleteListing(listing.id)}
                              disabled={deletingId === listing.id}
                              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                            >
                              {deletingId === listing.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                          <span>{listing.views} views</span>
                          <span>{listing._count?.savedBy || 0} saves</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar: Quick Actions + Recent Messages */}
          <div className="space-y-4">
            {/* Quick Actions */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link href="/matches" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <Sparkles className="w-5 h-5 text-purple-500" />
                  <span className="text-sm font-medium text-gray-700">View AI Matches</span>
                </Link>
                <Link href="/messages" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <MessageCircle className="w-5 h-5 text-blue-500" />
                  <span className="text-sm font-medium text-gray-700">
                    Messages
                    {unreadCount > 0 && <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">{unreadCount}</span>}
                  </span>
                </Link>
                <Link href="/listings" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <Home className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-medium text-gray-700">Browse Listings</span>
                </Link>
                <Link href="/profile/setup" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <Users className="w-5 h-5 text-orange-500" />
                  <span className="text-sm font-medium text-gray-700">Update Profile</span>
                </Link>
              </div>
            </div>

            {/* Recent Messages */}
            {conversations.length > 0 && (
              <div className="card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">Recent Messages</h3>
                  <Link href="/messages" className="text-sm text-primary-600 hover:underline">View all</Link>
                </div>
                <div className="space-y-3">
                  {conversations.map((conv) => (
                    <Link key={conv.id} href={`/messages?conversationId=${conv.id}`} className="flex items-center gap-3 hover:bg-gray-50 p-2 rounded-lg transition-colors">
                      <img
                        src={getAvatarUrl(conv.otherUser)}
                        alt={conv.otherUser.name}
                        className="w-9 h-9 rounded-full flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">{conv.otherUser.name}</span>
                          {conv.unreadCount > 0 && (
                            <span className="bg-primary-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 truncate">{conv.lastMessage?.content || 'Start chatting'}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
