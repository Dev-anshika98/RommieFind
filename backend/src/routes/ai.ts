import { Router, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../index';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types';
import {
  calculateCompatibilityScore,
  chat,
  generateListingDescription,
  analyzeSafety,
  rankUsersForListing,
} from '../services/aiService';

const router = Router();

// Strict rate limit for AI endpoints (they cost $)
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: { success: false, error: 'Too many AI requests. Please wait a moment.' },
});

router.use(aiLimiter);

// POST /api/ai/match — Calculate compatibility between current user and another
router.post('/match', authenticate, async (req: AuthRequest, res: Response) => {
  const { targetUserId } = req.body;

  if (!targetUserId) {
    res.status(400).json({ success: false, error: 'targetUserId required' });
    return;
  }

  if (targetUserId === req.user!.id) {
    res.status(400).json({ success: false, error: 'Cannot match with yourself' });
    return;
  }

  const [myProfile, theirProfile, theirUser] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId: req.user!.id } }),
    prisma.userProfile.findUnique({ where: { userId: targetUserId } }),
    prisma.user.findUnique({ where: { id: targetUserId }, select: { name: true } }),
  ]);

  if (!myProfile || !theirProfile) {
    res.status(400).json({
      success: false,
      error: 'Both users must have complete profiles for matching',
    });
    return;
  }

  if (!myProfile.isComplete || !theirProfile.isComplete) {
    res.status(400).json({
      success: false,
      error: 'Both users must complete their lifestyle profiles first',
    });
    return;
  }

  // Check for existing match
  const existing = await prisma.match.findFirst({
    where: {
      OR: [
        { userId1: req.user!.id, userId2: targetUserId },
        { userId1: targetUserId, userId2: req.user!.id },
      ],
    },
  });

  if (existing && existing.updatedAt > new Date(Date.now() - 24 * 60 * 60 * 1000)) {
    // Return cached match if calculated within 24 hours
    res.json({ success: true, data: existing, cached: true });
    return;
  }

  // Calculate new score via AI
  let score;
  try {
    score = await calculateCompatibilityScore(
      { ...myProfile, name: req.user!.name },
      { ...theirProfile, name: theirUser?.name || 'User' }
    );
  } catch (err: any) {
    console.error('AI match error:', err?.message);
    res.status(503).json({ success: false, error: 'AI service is temporarily unavailable. Please try again in a moment.' });
    return;
  }

  // Upsert match record
  const match = await prisma.match.upsert({
    where: existing
      ? { id: existing.id }
      : { userId1_userId2: { userId1: req.user!.id, userId2: targetUserId } },
    update: {
      score: score.overall,
      scoreDetails: score as any,
      aiReasoning: score.reasoning,
    },
    create: {
      userId1: req.user!.id,
      userId2: targetUserId,
      score: score.overall,
      scoreDetails: score as any,
      aiReasoning: score.reasoning,
    },
  });

  res.json({ success: true, data: { match, scoreDetails: score } });
});

// GET /api/ai/my-matches — Get AI-suggested matches for the current user
router.get('/my-matches', authenticate, async (req: AuthRequest, res: Response) => {
  const myProfile = await prisma.userProfile.findUnique({
    where: { userId: req.user!.id },
  });

  if (!myProfile?.isComplete) {
    res.status(400).json({
      success: false,
      error: 'Complete your profile to see AI matches',
    });
    return;
  }

  // Get existing scored matches
  const existingMatches = await prisma.match.findMany({
    where: {
      OR: [{ userId1: req.user!.id }, { userId2: req.user!.id }],
    },
    include: {
      user1: { select: { id: true, name: true, avatar: true, isVerified: true } },
      user2: { select: { id: true, name: true, avatar: true, isVerified: true } },
    },
    orderBy: { score: 'desc' },
  });

  // IDs already scored
  const scoredUserIds = new Set(
    existingMatches.map((m) => (m.userId1 === req.user!.id ? m.userId2 : m.userId1))
  );

  // Find users not yet scored — with complete profiles
  const potentialMatches = await prisma.user.findMany({
    where: {
      id: { not: req.user!.id, notIn: [...scoredUserIds] },
      isActive: true,
      profile: { isComplete: true },
    },
    select: {
      id: true,
      name: true,
      avatar: true,
      isVerified: true,
      profile: {
        select: {
          age: true,
          gender: true,
          occupation: true,
          preferredCity: true,
          budgetMin: true,
          budgetMax: true,
          sleepSchedule: true,
        },
      },
    },
    take: 20,
  });

  // Format scored matches
  const formattedMatches = existingMatches.map((m) => ({
    ...m,
    otherUser: m.userId1 === req.user!.id ? m.user2 : m.user1,
    scoreDetails: m.scoreDetails as any,
  }));

  res.json({
    success: true,
    data: {
      matches: formattedMatches,
      potentialMatches,
    },
  });
});

// POST /api/ai/chat — AI Chat Assistant
router.post('/chat', authenticate, async (req: AuthRequest, res: Response) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ success: false, error: 'messages array required' });
    return;
  }

  // Build user context from their profile
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { profile: true },
  });

  const userContext = user?.profile
    ? `User's name: ${user.name}. Budget: ₹${user.profile.budgetMin}-₹${user.profile.budgetMax}. Preferred city: ${user.profile.preferredCity || 'Not set'}. Profile complete: ${user.profile.isComplete}.`
    : `User's name: ${user?.name}. Profile not yet set up.`;

  const reply = await chat(messages, userContext);

  res.json({ success: true, data: { reply } });
});

// POST /api/ai/generate-listing — Generate listing title & description
router.post('/generate-listing', authenticate, async (req: AuthRequest, res: Response) => {
  const {
    propertyType, city, area, rent, deposit,
    availableRooms, furnished, amenities,
    preferredGender, rules, moveInDate,
  } = req.body;

  if (!propertyType || !city || !rent) {
    res.status(400).json({ success: false, error: 'propertyType, city, and rent required' });
    return;
  }

  const result = await generateListingDescription({
    propertyType,
    city,
    area: area || city,
    rent: parseInt(rent),
    deposit: deposit ? parseInt(deposit) : undefined,
    availableRooms: parseInt(availableRooms) || 1,
    furnished: furnished || false,
    amenities: amenities || [],
    preferredGender: preferredGender || 'Any',
    rules: rules || [],
    moveInDate: moveInDate || new Date().toISOString().split('T')[0],
  });

  res.json({ success: true, data: result });
});

// POST /api/ai/safety-check — Run safety analysis
router.post('/safety-check', authenticate, async (req: AuthRequest, res: Response) => {
  const { type, listingId, userId: targetUserId } = req.body;

  if (!type || !['listing', 'user_profile'].includes(type)) {
    res.status(400).json({ success: false, error: 'type must be "listing" or "user_profile"' });
    return;
  }

  let content: Record<string, any> = {};

  if (type === 'listing' && listingId) {
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: { user: { select: { name: true, isVerified: true, createdAt: true } } },
    });
    if (!listing) {
      res.status(404).json({ success: false, error: 'Listing not found' });
      return;
    }
    content = {
      title: listing.title,
      description: listing.description,
      rent: listing.rent,
      city: listing.city,
      area: listing.area,
      propertyType: listing.propertyType,
      amenities: listing.amenities,
      photos: listing.photos.length,
      postedBy: listing.user,
      createdAt: listing.createdAt,
    };
  } else if (type === 'user_profile' && targetUserId) {
    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: { profile: true },
    });
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }
    content = {
      name: user.name,
      isVerified: user.isVerified,
      memberSince: user.createdAt,
      profile: user.profile,
    };
  } else {
    res.status(400).json({ success: false, error: 'listingId or userId required' });
    return;
  }

  const analysis = await analyzeSafety({ type, content });

  // Update listing safety score if it's a listing check
  if (type === 'listing' && listingId) {
    await prisma.listing.update({
      where: { id: listingId },
      data: {
        safetyScore: analysis.safetyScore,
        safetyFlags: analysis.flags,
      },
    });
  }

  res.json({ success: true, data: analysis });
});

// GET /api/ai/listing/:id/matches — Find compatible users for a listing
router.get('/listing/:id/matches', authenticate, async (req: AuthRequest, res: Response) => {
  const listing = await prisma.listing.findUnique({
    where: { id: req.params.id },
  });

  if (!listing) {
    res.status(404).json({ success: false, error: 'Listing not found' });
    return;
  }

  if (listing.userId !== req.user!.id) {
    res.status(403).json({ success: false, error: 'Only listing owner can view matches' });
    return;
  }

  // Find users whose budget fits and city matches
  const users = await prisma.user.findMany({
    where: {
      id: { not: req.user!.id },
      isActive: true,
      profile: {
        isComplete: true,
        budgetMax: { gte: listing.rent },
        OR: [
          { preferredCity: { contains: listing.city, mode: 'insensitive' } },
          { preferredCity: null },
        ],
      },
    },
    include: { profile: true },
    take: 30,
  });

  const usersWithProfile = users
    .filter((u) => u.profile)
    .map((u) => ({ ...u.profile!, id: u.id, name: u.name }));

  const rankings = await rankUsersForListing(
    { title: listing.title, rent: listing.rent, city: listing.city, propertyType: listing.propertyType },
    usersWithProfile
  );

  // Fetch user details for ranked results
  const rankedUserIds = rankings.map((r) => r.userId);
  const rankedUsers = await prisma.user.findMany({
    where: { id: { in: rankedUserIds } },
    select: { id: true, name: true, avatar: true, isVerified: true, profile: true },
  });

  const result = rankings.map((r) => ({
    ...r,
    user: rankedUsers.find((u) => u.id === r.userId),
  }));

  res.json({ success: true, data: result });
});

export default router;
