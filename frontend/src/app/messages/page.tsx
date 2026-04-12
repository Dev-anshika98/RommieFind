'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { io as socketIO, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import {
  Send, MessageCircle, Search, Loader2,
  ArrowLeft, Home,
} from 'lucide-react';
import { messagesApi } from '@/lib/api';
import { getUser, getAccessToken, getAvatarUrl, AuthUser } from '@/lib/auth';
import Link from 'next/link';
import { format } from 'date-fns';

let socket: Socket | null = null;

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<AuthUser | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(searchParams.get('conversationId'));
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const u = getUser();
    if (!u) { router.push('/auth/login'); return; }
    setUser(u);
    fetchConversations();
    initSocket();

    return () => {
      socket?.disconnect();
      socket = null;
    };
  }, []);

  useEffect(() => {
    if (activeConvId) {
      fetchMessages(activeConvId);
    }
  }, [activeConvId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initSocket = () => {
    const token = getAccessToken();
    if (!token) return;

    socket = socketIO(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
    });

    socket.on('message:new', (message: any) => {
      if (message.conversationId === activeConvId) {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.find((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
        scrollToBottom();
      }
      // Update conversations list
      setConversations((prev) =>
        prev.map((c) =>
          c.id === message.conversationId
            ? { ...c, lastMessage: { content: message.content, senderId: message.senderId, createdAt: message.createdAt } }
            : c
        )
      );
    });

    socket.on('typing:start', (data: any) => {
      if (data.conversationId === activeConvId) setIsTyping(true);
    });

    socket.on('typing:stop', (data: any) => {
      if (data.conversationId === activeConvId) setIsTyping(false);
    });
  };

  const fetchConversations = async () => {
    setIsLoading(true);
    try {
      const res = await messagesApi.getConversations();
      setConversations(res.data.data);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      const res = await messagesApi.getMessages(convId);
      setMessages(res.data.data.messages);
      setActiveConv(res.data.data.conversation);
      // Update unread count in conversations list
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
      );
    } catch {
      toast.error('Failed to load messages');
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeConv || !activeConvId || sending) return;
    setSending(true);
    const content = newMessage;
    setNewMessage('');

    // Optimistic update
    const tempMsg = {
      id: `temp_${Date.now()}`,
      content,
      senderId: user!.id,
      sender: user,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    setMessages((prev) => [...prev, tempMsg]);

    try {
      socket?.emit('message:send', {
        conversationId: activeConvId,
        receiverId: activeConv.otherUser.id,
        content,
      });
    } catch {
      // Fallback to HTTP if socket fails
      await messagesApi.send({
        receiverId: activeConv.otherUser.id,
        content,
        listingId: activeConv.listing?.id,
      });
    } finally {
      setSending(false);
    }
  };

  const handleTyping = () => {
    if (!activeConv || !activeConvId) return;
    socket?.emit('typing:start', { conversationId: activeConvId, receiverId: activeConv.otherUser.id });

    if (typingTimeout) clearTimeout(typingTimeout);
    const timeout = setTimeout(() => {
      socket?.emit('typing:stop', { conversationId: activeConvId, receiverId: activeConv.otherUser.id });
    }, 2000);
    setTypingTimeout(timeout);
  };

  const filteredConversations = conversations.filter((c) =>
    c.otherUser.name.toLowerCase().includes(search.toLowerCase())
  );

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Conversations Sidebar */}
      <div className={`${activeConvId ? 'hidden sm:flex' : 'flex'} flex-col w-full sm:w-80 bg-white border-r border-gray-200`}>
        <div className="p-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              className="input-field pl-9 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="skeleton w-10 h-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-3 w-3/4" />
                    <div className="skeleton h-2 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-12 px-4">
              <MessageCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No conversations yet</p>
              <Link href="/matches" className="text-primary-600 text-sm hover:underline mt-1 inline-block">
                View your matches
              </Link>
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors text-left ${
                  activeConvId === conv.id ? 'bg-primary-50' : ''
                }`}
              >
                <div className="relative flex-shrink-0">
                  <img
                    src={getAvatarUrl(conv.otherUser)}
                    alt={conv.otherUser.name}
                    className="w-11 h-11 rounded-full"
                  />
                  {conv.unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-primary-500 text-white rounded-full text-xs flex items-center justify-center">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium text-gray-900 ${conv.unreadCount > 0 ? 'font-semibold' : ''}`}>
                      {conv.otherUser.name}
                    </span>
                    {conv.lastMessage && (
                      <span className="text-xs text-gray-400">
                        {format(new Date(conv.lastMessage.createdAt), 'HH:mm')}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs truncate ${conv.unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                    {conv.lastMessage
                      ? `${conv.lastMessage.senderId === user.id ? 'You: ' : ''}${conv.lastMessage.content}`
                      : 'Start a conversation'}
                  </p>
                  {conv.listing && (
                    <p className="text-xs text-primary-500 truncate">{conv.listing.title}</p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Message Thread */}
      <div className={`${activeConvId ? 'flex' : 'hidden sm:flex'} flex-1 flex-col`}>
        {!activeConvId ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-700">Select a conversation</h3>
              <p className="text-gray-400 text-sm mt-1">Choose from the list or start a new one from listings</p>
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
              <button
                onClick={() => setActiveConvId(null)}
                className="sm:hidden p-1 text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              {activeConv && (
                <>
                  <img
                    src={getAvatarUrl(activeConv.otherUser)}
                    alt={activeConv.otherUser.name}
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <div className="font-semibold text-gray-900">{activeConv.otherUser.name}</div>
                    {isTyping && <div className="text-xs text-green-500 animate-pulse">typing...</div>}
                  </div>
                  {activeConv.listing && (
                    <Link
                      href={`/listings/${activeConv.listing.id}`}
                      className="ml-auto flex items-center gap-2 text-xs text-primary-600 hover:bg-primary-50 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Home className="w-4 h-4" />
                      {activeConv.listing.title}
                    </Link>
                  )}
                </>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {messages.map((msg) => {
                const isMine = msg.senderId === user.id;
                return (
                  <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    {!isMine && (
                      <img
                        src={getAvatarUrl(activeConv?.otherUser)}
                        alt=""
                        className="w-7 h-7 rounded-full mr-2 self-end flex-shrink-0"
                      />
                    )}
                    <div className={`max-w-xs lg:max-w-md ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm ${
                          isMine
                            ? 'bg-primary-600 text-white rounded-br-sm'
                            : 'bg-white text-gray-900 shadow-sm rounded-bl-sm'
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="text-xs text-gray-400 mt-1 px-1">
                        {format(new Date(msg.createdAt), 'HH:mm')}
                        {isMine && (msg.isRead ? ' ✓✓' : ' ✓')}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-gray-200 p-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  className="input-field flex-1"
                  value={newMessage}
                  onChange={(e) => {
                    setNewMessage(e.target.value);
                    handleTyping();
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                />
                <button
                  onClick={sendMessage}
                  disabled={sending || !newMessage.trim()}
                  className="btn-primary px-4 flex items-center gap-2"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense>
      <MessagesContent />
    </Suspense>
  );
}
