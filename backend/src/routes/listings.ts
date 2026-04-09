import { Router, Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authenticate, optionalAuth } from '../middleware/auth';
import { AuthRequest, ListingFilters } from '../types';

const router = Router();

// GET /api/listings — Browse listings with filters
router.get('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  const {
    city, area, propertyType, minRent, maxRent,
    preferredGender, furnished, availableFrom,
    page = '1', limit = '12', sortBy = 'createdAt', sortOrder = 'desc',
    search,
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
  const skip = (pageNum - 1) * limitNum;

  const where: any = { isAvailable: true };

  if (city) where.city = { contains: city, mode: 'insensitive' };
  if (area) where.area = { contains: area, mode: 'insensitive' };
  if (propertyType) where.propertyType = propertyType;
  if (minRent || maxRent) {
    where.rent = {};
    if (minRent) where.rent.gte = parseInt(minRent);
    if (maxRent) where.rent.lte = parseInt(maxRent);
  }
  if (preferredGender) where.preferredGender = preferredGender;
  if (furnished === 'true') where.furnished = true;
  if (availableFrom) where.availableFrom = { lte: new Date(availableFrom) };
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { city: { contains: search, mode: 'insensitive' } },
      { area: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, avatar: true, isVerified: true } },
        _count: { select: { savedBy: true } },
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limitNum,
    }),
    prisma.listing.count({ where }),
  ]);

  // If user is logged in, check which ones they've saved
  let savedIds: string[] = [];
  if (req.user) {
    const saved = await prisma.savedListing.findMany({
      where: { userId: req.user.id },
      select: { listingId: true },
    });
    savedIds = saved.map((s) => s.listingId);
  }

  const listingsWithSaved = listings.map((l) => ({
    ...l,
    isSaved: savedIds.includes(l.id),
  }));

  res.json({
    success: true,
    data: listingsWithSaved,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

// GET /api/listings/:id — Get single listing
router.get('/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
  const listing = await prisma.listing.findUnique({
    where: { id: req.params.id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatar: true,
          isVerified: true,
          createdAt: true,
          profile: {
            select: {
              age: true,
              occupation: true,
              bio: true,
              languages: true,
              interests: true,
            },
          },
          _count: { select: { listings: true } },
        },
      },
      _count: { select: { savedBy: true } },
    },
  });

  if (!listing) {
    res.status(404).json({ success: false, error: 'Listing not found' });
    return;
  }

  // Increment view count
  await prisma.listing.update({
    where: { id: req.params.id },
    data: { views: { increment: 1 } },
  });

  // Check if saved
  let isSaved = false;
  if (req.user) {
    const saved = await prisma.savedListing.findUnique({
      where: { userId_listingId: { userId: req.user.id, listingId: listing.id } },
    });
    isSaved = !!saved;
  }

  res.json({ success: true, data: { ...listing, isSaved } });
});

// POST /api/listings — Create listing
router.post(
  '/',
  authenticate,
  [
    body('title').trim().isLength({ min: 10, max: 100 }).withMessage('Title must be 10-100 chars'),
    body('description').trim().isLength({ min: 50 }).withMessage('Description must be at least 50 chars'),
    body('propertyType').isIn(['PG', 'FLAT', 'COLIVING']).withMessage('Invalid property type'),
    body('rent').isInt({ min: 1000 }).withMessage('Rent must be at least ₹1000'),
    body('city').trim().notEmpty().withMessage('City required'),
    body('area').trim().notEmpty().withMessage('Area required'),
    body('availableFrom').isISO8601().withMessage('Valid date required'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const {
      title, description, propertyType, rent, deposit,
      city, area, address, pincode,
      totalRooms, availableRooms, furnished,
      preferredGender, occupationPref,
      amenities, rules, photos,
      availableFrom, aiGenerated,
    } = req.body;

    const listing = await prisma.listing.create({
      data: {
        userId: req.user!.id,
        title,
        description,
        propertyType,
        rent: parseInt(rent),
        deposit: deposit ? parseInt(deposit) : undefined,
        city,
        area,
        address,
        pincode,
        totalRooms: totalRooms ? parseInt(totalRooms) : undefined,
        availableRooms: availableRooms ? parseInt(availableRooms) : 1,
        furnished: furnished || false,
        preferredGender: preferredGender || 'ANY',
        occupationPref,
        amenities: amenities || [],
        rules: rules || [],
        photos: photos || [],
        availableFrom: new Date(availableFrom),
        aiGenerated: aiGenerated || false,
      },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: listing,
      message: 'Listing created successfully',
    });
  }
);

// PUT /api/listings/:id — Update listing
router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const listing = await prisma.listing.findUnique({ where: { id: req.params.id } });

  if (!listing) {
    res.status(404).json({ success: false, error: 'Listing not found' });
    return;
  }

  if (listing.userId !== req.user!.id) {
    res.status(403).json({ success: false, error: 'Not authorized' });
    return;
  }

  const updated = await prisma.listing.update({
    where: { id: req.params.id },
    data: {
      ...req.body,
      rent: req.body.rent ? parseInt(req.body.rent) : undefined,
      availableFrom: req.body.availableFrom ? new Date(req.body.availableFrom) : undefined,
    },
  });

  res.json({ success: true, data: updated });
});

// DELETE /api/listings/:id
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const listing = await prisma.listing.findUnique({ where: { id: req.params.id } });

  if (!listing) {
    res.status(404).json({ success: false, error: 'Listing not found' });
    return;
  }

  if (listing.userId !== req.user!.id) {
    res.status(403).json({ success: false, error: 'Not authorized' });
    return;
  }

  await prisma.listing.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Listing deleted' });
});

// POST /api/listings/:id/save — Save/unsave a listing
router.post('/:id/save', authenticate, async (req: AuthRequest, res: Response) => {
  const existing = await prisma.savedListing.findUnique({
    where: {
      userId_listingId: { userId: req.user!.id, listingId: req.params.id },
    },
  });

  if (existing) {
    await prisma.savedListing.delete({
      where: { userId_listingId: { userId: req.user!.id, listingId: req.params.id } },
    });
    res.json({ success: true, saved: false, message: 'Removed from saved' });
  } else {
    await prisma.savedListing.create({
      data: { userId: req.user!.id, listingId: req.params.id },
    });
    res.json({ success: true, saved: true, message: 'Saved listing' });
  }
});

// GET /api/listings/user/mine — Get current user's listings
router.get('/user/mine', authenticate, async (req: AuthRequest, res: Response) => {
  const listings = await prisma.listing.findMany({
    where: { userId: req.user!.id },
    include: {
      _count: { select: { savedBy: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: listings });
});

export default router;
