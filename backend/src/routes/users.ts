import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types';

const router = Router();

// GET /api/users/me — Get current user's full profile
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      phone: true,
      isVerified: true,
      createdAt: true,
      profile: true,
      _count: {
        select: { listings: true, matchesAsUser1: true },
      },
    },
  });

  res.json({ success: true, data: user });
});

// PUT /api/users/profile — Update lifestyle profile
router.put(
  '/profile',
  authenticate,
  [
    body('age').optional().isInt({ min: 18, max: 100 }),
    body('budgetMin').optional().isInt({ min: 0 }),
    body('budgetMax').optional().isInt({ min: 0 }),
    body('cleanlinessLevel').optional().isInt({ min: 1, max: 5 }),
    body('noiseTolerance').optional().isInt({ min: 1, max: 5 }),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const {
      age, gender, occupation, bio,
      budgetMin, budgetMax, preferredCity, preferredAreas,
      moveInDate, stayDuration,
      sleepSchedule, cleanlinessLevel, noiseTolerance,
      smokingAllowed, petsAllowed, guestsAllowed, workFromHome,
      interests, languages, dealBreakers,
    } = req.body;

    // Check if profile is "complete enough"
    const isComplete = !!(
      age && gender && occupation && budgetMin && budgetMax &&
      preferredCity && sleepSchedule && cleanlinessLevel
    );

    const profile = await prisma.userProfile.upsert({
      where: { userId: req.user!.id },
      update: {
        age, gender, occupation, bio,
        budgetMin, budgetMax, preferredCity, preferredAreas,
        moveInDate: moveInDate ? new Date(moveInDate) : undefined,
        stayDuration, sleepSchedule,
        cleanlinessLevel, noiseTolerance,
        smokingAllowed, petsAllowed, guestsAllowed, workFromHome,
        interests, languages, dealBreakers,
        isComplete,
      },
      create: {
        userId: req.user!.id,
        age, gender, occupation, bio,
        budgetMin, budgetMax, preferredCity, preferredAreas,
        moveInDate: moveInDate ? new Date(moveInDate) : undefined,
        stayDuration, sleepSchedule,
        cleanlinessLevel, noiseTolerance,
        smokingAllowed, petsAllowed, guestsAllowed, workFromHome,
        interests, languages, dealBreakers,
        isComplete,
      },
    });

    res.json({ success: true, data: profile, message: 'Profile updated successfully' });
  }
);

// PUT /api/users/me — Update basic info (name, avatar, phone)
router.put('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const { name, phone, avatar } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: { name, phone, avatar },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      phone: true,
      isVerified: true,
    },
  });

  res.json({ success: true, data: user });
});

// GET /api/users/:id — View another user's public profile
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id, isActive: true },
    select: {
      id: true,
      name: true,
      avatar: true,
      isVerified: true,
      createdAt: true,
      profile: {
        select: {
          age: true,
          gender: true,
          occupation: true,
          bio: true,
          sleepSchedule: true,
          cleanlinessLevel: true,
          noiseTolerance: true,
          smokingAllowed: true,
          petsAllowed: true,
          guestsAllowed: true,
          workFromHome: true,
          interests: true,
          languages: true,
          preferredCity: true,
          stayDuration: true,
          budgetMin: true,
          budgetMax: true,
        },
      },
      listings: {
        where: { isAvailable: true },
        select: {
          id: true,
          title: true,
          rent: true,
          city: true,
          area: true,
          propertyType: true,
          photos: true,
        },
        take: 3,
      },
      _count: {
        select: { listings: true },
      },
    },
  });

  if (!user) {
    res.status(404).json({ success: false, error: 'User not found' });
    return;
  }

  res.json({ success: true, data: user });
});

// GET /api/users/:id/compatibility — Get AI compatibility score with another user
router.get('/:id/compatibility', authenticate, async (req: AuthRequest, res: Response) => {
  const [myProfile, theirProfile] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId: req.user!.id } }),
    prisma.userProfile.findUnique({ where: { userId: req.params.id } }),
  ]);

  if (!myProfile || !theirProfile) {
    res.status(400).json({
      success: false,
      error: 'Both users need complete profiles for compatibility check',
    });
    return;
  }

  // Check if match already exists
  const existingMatch = await prisma.match.findFirst({
    where: {
      OR: [
        { userId1: req.user!.id, userId2: req.params.id },
        { userId1: req.params.id, userId2: req.user!.id },
      ],
    },
  });

  if (existingMatch) {
    res.json({ success: true, data: existingMatch });
    return;
  }

  // Will be calculated by AI service (frontend should call /api/ai/match for new calculations)
  res.json({
    success: true,
    data: null,
    message: 'No compatibility score yet. Use AI match endpoint to calculate.',
  });
});

// GET /api/users/saved-listings — Get user's saved listings
router.get('/saved/listings', authenticate, async (req: AuthRequest, res: Response) => {
  const saved = await prisma.savedListing.findMany({
    where: { userId: req.user!.id },
    include: {
      listing: {
        include: {
          user: { select: { id: true, name: true, avatar: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: saved.map((s) => s.listing) });
});

export default router;
