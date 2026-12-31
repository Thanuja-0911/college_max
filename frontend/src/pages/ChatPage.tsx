import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Send,
  Phone,
  Video,
  Smile,
  Paperclip,
  Check,
  CheckCheck,
  Search,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { chatService } from '../services/chatService.js';
import { useAuth } from '../context/AuthContext.js';
import { useSocket } from '../context/SocketContext.js';
import { useCall } from '../context/CallContext.js';
import { Conversation, Message } from '../types/index.js';

export const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const { socket, onlineUserIds } = useSocket();
  const { startCall } = useCall();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(searchParams.get('conversationId'));
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputContent, setInputContent] = useState('');
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<any>(null);

  // Load user conversations
  const loadConversations = async () => {
    try {
      const data = await chatService.getConversations();
      setConversations(data);
      if (!selectedConvId && data.length > 0) {
        setSelectedConvId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Sync selectedConvId with URL query params
  useEffect(() => {
    const urlConvId = searchParams.get('conversationId');
    if (urlConvId && urlConvId !== selectedConvId) {
      setSelectedConvId(urlConvId);
    }
  }, [searchParams]);

  // Load messages when selected conversation changes
  useEffect(() => {
    if (!selectedConvId) return;

    async function loadMessages() {
      try {
        const msgs = await chatService.getMessages(selectedConvId!);
        setMessages(msgs);
        socket?.emit('join_conversation', selectedConvId);
      } catch (err) {
        console.error('Failed to load messages:', err);
      }
    }

    loadMessages();

    return () => {
      socket?.emit('leave_conversation', selectedConvId);
    };
  }, [selectedConvId, socket]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  // Socket event listeners for real-time messaging & typing
  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (msg: Message) => {
      if (msg.conversationId === selectedConvId) {
        setMessages((prev) => [...prev, msg]);
      }
      // Refresh conversations list to update last message
      loadConversations();
    };

    const handleUserTyping = ({ conversationId, userName, isTyping }: any) => {
      if (conversationId === selectedConvId) {
        setTypingUser(isTyping ? userName : null);
      }
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('user_typing', handleUserTyping);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('user_typing', handleUserTyping);
    };
  }, [socket, selectedConvId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputContent(e.target.value);

    if (!selectedConvId || !socket) return;

    socket.emit('typing_start', {
      conversationId: selectedConvId,
      userName: user?.profile?.fullName || 'Student',
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing_stop', { conversationId: selectedConvId });
    }, 2000);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputContent.trim() || !selectedConvId) return;

    const text = inputContent.trim();
    setInputContent('');
    socket?.emit('typing_stop', { conversationId: selectedConvId });

    try {
      await chatService.sendMessage(selectedConvId, text);
    } catch (err: any) {
      alert('Failed to send message');
    }
  };

  const currentConv = conversations.find((c) => c.id === selectedConvId);
  const otherUser = currentConv?.otherUser;
  const isOtherOnline = otherUser?.id ? onlineUserIds.has(otherUser.id) || otherUser.isOnline : false;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex h-[calc(100vh-8rem)] animate-fade-in">
      {/* Left Conversations Sidebar */}
      <div className="w-80 shrink-0 border-r border-slate-200 flex flex-col bg-slate-50/50">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Conversations</h2>
          <p className="text-[11px] text-slate-500">Real-time student chat & WebRTC calls</p>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loading ? (
            <div className="p-4 text-center text-xs text-slate-400">Loading chats...</div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No conversations yet. Connect with a student on the Discover tab to start chatting!</p>
            </div>
          ) : (
            conversations.map((conv) => {
              const partner = conv.otherUser;
              const isSelected = conv.id === selectedConvId;
              const isPartnerOnline = partner?.id ? onlineUserIds.has(partner.id) || partner.isOnline : false;

              return (
                <button
                  key={conv.id}
                  onClick={() => {
                    setSelectedConvId(conv.id);
                    setSearchParams({ conversationId: conv.id });
                  }}
                  className={`w-full p-3 rounded-2xl text-left flex items-start space-x-3 transition ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="relative shrink-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-xs ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {partner?.profile?.fullName?.charAt(0) || 'U'}
                    </div>
                    {isPartnerOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs truncate">
                        {partner?.profile?.fullName || 'Student'}
                      </span>
                      {conv.lastMessage && (
                        <span className={`text-[10px] ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                          {new Date(conv.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-xs truncate mt-0.5 ${
                        isSelected ? 'text-indigo-100' : 'text-slate-500'
                      }`}
                    >
                      {conv.lastMessage?.content || 'Start a discussion...'}
                    </div>
                  </div>

                  {conv.unreadCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {conv.unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Chat Pane */}
      {selectedConvId && otherUser ? (
        <div className="flex-1 flex flex-col bg-slate-50/20">
          {/* Active Chat Header */}
          <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between shadow-sm">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 text-indigo-700 font-extrabold flex items-center justify-center text-sm border border-indigo-200">
                  {otherUser.profile?.fullName?.charAt(0) || 'U'}
                </div>
                {isOtherOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
              </div>

              <div>
                <h3 className="font-bold text-sm text-slate-900">{otherUser.profile?.fullName}</h3>
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <span>{otherUser.profile?.department}</span>
                  <span>•</span>
                  {isOtherOnline ? (
                    <span className="text-emerald-600 font-semibold">Online</span>
                  ) : (
                    <span>Last seen recently</span>
                  )}
                </div>
              </div>
            </div>

            {/* WebRTC Call buttons */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => startCall(otherUser.id, otherUser.profile?.fullName || 'Student', false)}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 transition"
                title="Start Voice Call"
              >
                <Phone className="w-4 h-4" />
              </button>
              <button
                onClick={() => startCall(otherUser.id, otherUser.profile?.fullName || 'Student', true)}
                className="p-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition"
                title="Start Video Call"
              >
                <Video className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-6 space-y-3">
            {messages.map((m) => {
              const isMine = m.senderId === user?.id;

              return (
                <div
                  key={m.id}
                  className={`flex items-end space-x-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-md rounded-2xl px-4 py-2.5 text-xs shadow-sm leading-relaxed ${
                      isMine
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                    }`}
                  >
                    <div className="whitespace-pre-line">{m.content}</div>
                    <div
                      className={`text-[9px] mt-1 text-right flex items-center justify-end gap-1 ${
                        isMine ? 'text-indigo-200' : 'text-slate-400'
                      }`}
                    >
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {isMine && (m.readAt ? <CheckCheck className="w-3 h-3 text-emerald-300" /> : <Check className="w-3 h-3" />)}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Live Typing Indicator */}
            {typingUser && (
              <div className="text-[11px] text-slate-500 italic flex items-center gap-1.5 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                <span>{typingUser} is typing...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          <div className="p-4 bg-white border-t border-slate-200">
            <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
              <input
                type="text"
                value={inputContent}
                onChange={handleInputChange}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition"
              />
              <button
                type="submit"
                disabled={!inputContent.trim()}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-8 text-center text-slate-400 text-xs">
          Select a conversation from the sidebar to begin messaging.
        </div>
      )}
    </div>
  );
};
