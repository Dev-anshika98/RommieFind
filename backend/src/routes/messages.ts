import { Router, Response } from 'express';
import { prisma } from '../index';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types';

const router = Router();

// GET /api/messages/conversations — Get all conversations
router.get('/conversations', authenticate, async (req: AuthRequest, res: Response) => {
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ user1Id: req.user!.id }, { user2Id: req.user!.id }],
    },
    include: {
      user1: { select: { id: true, name: true, avatar: true } },
      user2: { select: { id: true, name: true, avatar: true } },
      listing: {
        select: { id: true, title: true, photos: true, rent: true, city: true },
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          content: true,
          createdAt: true,
          senderId: true,
          isRead: true,
        },
      },
      _count: {
        select: {
          messages: {
            where: { receiverId: req.user!.id, isRead: false },
          },
        },
      },
    },
    orderBy: { lastMessageAt: 'desc' },
  });

  // Format: show the "other" user for each conversation
  const formatted = conversations.map((conv) => {
    const otherUser = conv.user1Id === req.user!.id ? conv.user2 : conv.user1;
    return {
      id: conv.id,
      otherUser,
      listing: conv.listing,
      lastMessage: conv.messages[0] || null,
      unreadCount: conv._count.messages,
      updatedAt: conv.updatedAt,
    };
  });

  res.json({ success: true, data: formatted });
});

// GET /api/messages/:conversationId — Get messages in conversation
router.get('/:conversationId', authenticate, async (req: AuthRequest, res: Response) => {
  const { page = '1', limit = '50' } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit));
  const skip = (pageNum - 1) * limitNum;

  // Verify user is part of this conversation
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: req.params.conversationId,
      OR: [{ user1Id: req.user!.id }, { user2Id: req.user!.id }],
    },
    include: {
      user1: { select: { id: true, name: true, avatar: true } },
      user2: { select: { id: true, name: true, avatar: true } },
      listing: { select: { id: true, title: true, photos: true, rent: true } },
    },
  });

  if (!conversation) {
    res.status(404).json({ success: false, error: 'Conversation not found' });
    return;
  }

  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where: { conversationId: req.params.conversationId },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
      },
      orderBy: { createdAt: 'asc' },
      skip,
      take: limitNum,
    }),
    prisma.message.count({ where: { conversationId: req.params.conversationId } }),
  ]);

  // Mark unread messages as read
  await prisma.message.updateMany({
    where: {
      conversationId: req.params.conversationId,
      receiverId: req.user!.id,
      isRead: false,
    },
    data: { isRead: true },
  });

  res.json({
    success: true,
    data: {
      conversation: {
        ...conversation,
        otherUser: conversation.user1Id === req.user!.id ? conversation.user2 : conversation.user1,
      },
      messages,
    },
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

// POST /api/messages — Start a new conversation or send in existing
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  const { receiverId, content, listingId } = req.body;

  if (!receiverId || !content) {
    res.status(400).json({ success: false, error: 'receiverId and content required' });
    return;
  }

  if (receiverId === req.user!.id) {
    res.status(400).json({ success: false, error: 'Cannot message yourself' });
    return;
  }

  // Find or create conversation
  let conversation = await prisma.conversation.findFirst({
    where: {
      OR: [
        { user1Id: req.user!.id, user2Id: receiverId, listingId: listingId || null },
        { user1Id: receiverId, user2Id: req.user!.id, listingId: listingId || null },
      ],
    },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        user1Id: req.user!.id,
        user2Id: receiverId,
        listingId: listingId || null,
        lastMessage: content,
        lastMessageAt: new Date(),
      },
    });
  }

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: req.user!.id,
      receiverId,
      content,
      listingId: listingId || null,
    },
    include: {
      sender: { select: { id: true, name: true, avatar: true } },
    },
  });

  // Update conversation
  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { lastMessage: content, lastMessageAt: new Date() },
  });

  res.status(201).json({
    success: true,
    data: { conversationId: conversation.id, message },
  });
});

// GET /api/messages/unread/count — Get total unread count
router.get('/unread/count', authenticate, async (req: AuthRequest, res: Response) => {
  const count = await prisma.message.count({
    where: { receiverId: req.user!.id, isRead: false },
  });

  res.json({ success: true, data: { count } });
});

export default router;
