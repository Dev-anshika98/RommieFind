import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import listingRoutes from './routes/listings';
import messageRoutes from './routes/messages';
import aiRoutes from './routes/ai';

// Middleware
import { errorHandler, notFound } from './middleware/errorHandler';

// Initialize
export const prisma = new PrismaClient();
const app = express();
app.set('trust proxy', 1);
const httpServer = createServer(app);

// Socket.io setup
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Track online users: userId -> socketId
const onlineUsers = new Map<string, string>();

// Socket.io authentication & events
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };
    (socket as any).userId = decoded.id;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  const userId = (socket as any).userId;
  console.log(`User connected: ${userId}`);

  // Track online status
  onlineUsers.set(userId, socket.id);
  io.emit('user:online', { userId });

  // Join personal room
  socket.join(`user:${userId}`);

  // Send message
  socket.on('message:send', async (data: {
    conversationId: string;
    receiverId: string;
    content: string;
    listingId?: string;
  }) => {
    try {
      // Save to DB
      const message = await prisma.message.create({
        data: {
          conversationId: data.conversationId,
          senderId: userId,
          receiverId: data.receiverId,
          content: data.content,
          listingId: data.listingId,
        },
        include: {
          sender: { select: { id: true, name: true, avatar: true } },
        },
      });

      // Update conversation's last message
      await prisma.conversation.update({
        where: { id: data.conversationId },
        data: {
          lastMessage: data.content,
          lastMessageAt: new Date(),
        },
      });

      // Emit to both sender and receiver
      io.to(`user:${userId}`).emit('message:new', message);
      io.to(`user:${data.receiverId}`).emit('message:new', message);
    } catch (error) {
      socket.emit('message:error', { error: 'Failed to send message' });
    }
  });

  // Typing indicators
  socket.on('typing:start', (data: { conversationId: string; receiverId: string }) => {
    io.to(`user:${data.receiverId}`).emit('typing:start', {
      conversationId: data.conversationId,
      userId,
    });
  });

  socket.on('typing:stop', (data: { conversationId: string; receiverId: string }) => {
    io.to(`user:${data.receiverId}`).emit('typing:stop', {
      conversationId: data.conversationId,
      userId,
    });
  });

  // Mark messages as read
  socket.on('messages:read', async (data: { conversationId: string; senderId: string }) => {
    await prisma.message.updateMany({
      where: {
        conversationId: data.conversationId,
        senderId: data.senderId,
        isRead: false,
      },
      data: { isRead: true },
    });

    io.to(`user:${data.senderId}`).emit('messages:read', {
      conversationId: data.conversationId,
    });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${userId}`);
    onlineUsers.delete(userId);
    io.emit('user:offline', { userId });
  });
});

// Express middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, error: 'Too many requests, please try again later.' },
});
app.use(globalLimiter);

// Stricter rate limit for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, error: 'Too many auth attempts, please try again later.' },
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'RoomieAI API is running',
    timestamp: new Date().toISOString(),
    onlineUsers: onlineUsers.size,
  });
});

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/ai', aiRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`
  🏠 RoomieAI Backend running!
  ✅ HTTP: http://localhost:${PORT}
  ✅ Socket.io ready
  🌍 Environment: ${process.env.NODE_ENV || 'development'}
  `);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing connections...');
  await prisma.$disconnect();
  process.exit(0);
});

export { io, onlineUsers };
