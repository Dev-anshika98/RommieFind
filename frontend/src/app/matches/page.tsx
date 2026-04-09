'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Sparkles, MessageCircle, User, Loader2, RefreshCw,
  CheckCircle2, AlertCircle, BadgeCheck,
} from 'lucide-react';
import { aiApi, messagesApi } from '@/lib/api';
import { getUser, getAvatarUrl } from '@/lib/auth';
import CompatibilityScore from '@/components/CompatibilityScore';

export default function MatchesPage() {
  const router = useRouter();
  const user = getUser();
  const [matches, setMatches] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [calculating, setCalculating] = useState<string | null>(null);

  useEffect(() => {
    if (!user) { router.push('/auth/login'); return; }
    fetchMatches();
  }, []);

  const fetchMatches = async () => {
    setIsLoading(true);
    try {
      const res = await aiApi.getMyMatches();
      setMatches(res.data.data.matches || []);
    } catch (err: any) {
      if (err.response?.status === 400) {
        toast.error('Complete your profile to see AI matches!');
        router.push('/profile/setup');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-amber-600';
    return 'text-red-500';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-50 border-green-200';
    if (score >= 60) return 'bg-amber-50 border-amber-200';
    return 'bg-red-50 border-red-200';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 85) return '🌟 Excellent Match';
    if (score >= 70) return '✅ Good Match';
    if (score >= 55) return '🤝 Fair Match';
    return '⚠️ Low Compatibility';
  };

  const startConversation = async (otherUserId: string, otherUserName: string) => {
    try {
      const res = await messagesApi.send({
        receiverId: otherUserId,
        content: `Hi ${otherUserName}! I saw we're a great match on RoomieAI. Would love to connect!`,
      });
      router.push(`/messages?conversationId=${res.data.data.conversationId}`);
    } catch {
      toast.error('Failed to start conversation');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-purple-600" />
              Your AI Matches
            </h1>
            <p className="text-gray-500 mt-1">
              Ranked by compatibility based on your lifestyle and preferences
            </p>
          </div>
          <button
            onClick={fetchMatches}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Profile completion prompt */}
        <div className="card p-4 mb-6 bg-gradient-to-r from-purple-50 to-blue-50 border-0">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-purple-600" />
            <div>
              <p className="text-sm font-medium text-gray-800">How matching works</p>
              <p className="text-xs text-gray-500">
                Our AI analyzes 6 compatibility dimensions: budget, lifestyle, schedule, preferences, location, and habits — giving each pair a score from 0-100.
              </p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card p-6 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="skeleton w-14 h-14 rounded-full" />
                  <div className="space-y-2">
                    <div className="skeleton h-4 w-24" />
                    <div className="skeleton h-3 w-16" />
                  </div>
                </div>
                <div className="skeleton h-16 w-full rounded-lg mb-4" />
                <div className="skeleton h-8 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : matches.length === 0 ? (
          <div className="text-center py-20">
            <Sparkles className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No matches yet</h3>
            <p className="text-gray-500 mb-6">
              Complete your profile to get AI-powered roommate matches. We need to know your lifestyle and preferences first!
            </p>
            <div className="flex gap-3 justify-center">
              <Link href="/profile/setup" className="btn-primary">
                Complete Profile
              </Link>
              <Link href="/listings" className="btn-secondary">
                Browse Listings
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {matches.map((match) => {
              const other = match.otherUser;
              const score = match.score;
              const details = match.scoreDetails;

              return (
                <div
                  key={match.id}
                  className="card hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => setSelectedMatch(selectedMatch?.id === match.id ? null : match)}
                >
                  <div className="p-5">
                    {/* User header */}
                    <div className="flex items-center gap-3 mb-4">
                      <img
                        src={getAvatarUrl(other)}
                        alt={other.name}
                        className="w-14 h-14 rounded-full"
                      />
                      <div>
                        <div className="flex items-center gap-1">
                          <span className="font-semibold text-gray-900">{other.name}</span>
                          {other.isVerified && <BadgeCheck className="w-4 h-4 text-blue-500" />}
                        </div>
                        <div className={`text-xs font-medium mt-0.5 ${getScoreColor(score)}`}>
                          {getScoreLabel(score)}
                        </div>
                      </div>
                    </div>

                    {/* Score ring */}
                    <div className={`rounded-xl p-4 border mb-4 ${getScoreBg(score)}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className={`text-3xl font-extrabold ${getScoreColor(score)}`}>
                            {Math.round(score)}%
                          </div>
                          <div className="text-xs text-gray-500">Compatibility</div>
                        </div>
                        {details && (
                          <div className="grid grid-cols-2 gap-1 text-xs">
                            {[
                              ['Budget', details.budgetCompatibility],
                              ['Lifestyle', details.lifestyleCompatibility],
                              ['Schedule', details.scheduleCompatibility],
                              ['Location', details.locationCompatibility],
                            ].map(([label, val]) => (
                              <div key={label as string} className="text-center">
                                <div className={`font-semibold ${getScoreColor(val as number)}`}>{Math.round(val as number)}%</div>
                                <div className="text-gray-400">{label}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Reasoning preview */}
                    {details?.reasoning && (
                      <p className="text-xs text-gray-500 mb-4 line-clamp-2">{details.reasoning}</p>
                    )}

                    {/* Highlights */}
                    {details?.highlights && details.highlights.length > 0 && (
                      <div className="mb-4 space-y-1">
                        {details.highlights.slice(0, 2).map((h: string, i: number) => (
                          <div key={i} className="flex items-center gap-1.5 text-xs text-green-700">
                            <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>{h}</span>
                          </div>
                        ))}
                        {details.concerns && details.concerns.length > 0 && (
                          <div className="flex items-center gap-1.5 text-xs text-amber-600">
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>{details.concerns[0]}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); startConversation(other.id, other.name); }}
                        className="flex-1 btn-primary text-sm py-2 flex items-center justify-center gap-1"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Message
                      </button>
                      <Link
                        href={`/users/${other.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 btn-secondary text-sm py-2 flex items-center justify-center gap-1"
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Match count */}
        {matches.length > 0 && (
          <p className="text-center text-gray-400 text-sm mt-8">
            Showing {matches.length} AI-calculated match{matches.length !== 1 ? 'es' : ''}
          </p>
        )}
      </div>
    </div>
  );
}
