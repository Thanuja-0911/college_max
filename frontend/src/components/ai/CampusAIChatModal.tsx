import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User as UserIcon, X, ExternalLink, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { aiService, AIChatResponse } from '../../services/aiService.js';

interface CampusAIChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  data?: any[];
  toolCalled?: string | null;
}

export const CampusAIChatModal: React.FC<CampusAIChatModalProps> = ({ isOpen, onClose }) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am your **Mohan Babu University Campus Assistant**. Ask me to find students with specific skills, discover mentors, or locate projects at MBU!',
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSend = async (queryText?: string) => {
    const text = queryText || input;
    if (!text.trim() || loading) return;

    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res: AIChatResponse = await aiService.chat(text, history);

      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: res.reply,
          data: res.data,
          toolCalled: res.toolCalled,
        },
      ]);
    } catch (err: any) {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: 'Sorry, I encountered an error connecting to the campus service. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sampleQueries = [
    'Find a senior who knows Java',
    'Show mentors for DSA and System Design',
    'Find React or Machine Learning projects',
    'Find 2nd year AI & DS students',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl flex flex-col h-[650px] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-800 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-bold text-sm tracking-wide flex items-center gap-2">
                MBU Campus AI Assistant
                <span className="text-[10px] bg-emerald-400 text-slate-900 font-extrabold px-1.5 py-0.5 rounded">
                  DATABASE CONNECTED
                </span>
              </h2>
              <p className="text-[11px] text-purple-200">
                Grounded queries across Mohan Babu University profiles & mentors
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start space-x-2.5 ${
                m.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 text-xs shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-line leading-relaxed">{m.content}</div>

                {/* Structured Database Results (Students/Mentors/Projects) */}
                {m.data && m.data.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 gap-2 pt-2 border-t border-slate-100">
                    {m.data.map((item: any, i: number) => (
                      <div
                        key={i}
                        className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 text-left hover:bg-indigo-50 transition"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-indigo-950">
                            {item.fullName || item.name || item.title}
                          </span>
                          {item.id && (
                            <Link
                              to={
                                item.userId
                                  ? `/profile/${item.userId}`
                                  : item.lead
                                  ? '/projects'
                                  : `/profile/${item.id}`
                              }
                              onClick={onClose}
                              className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                            >
                              <span>View</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          )}
                        </div>

                        {item.department && (
                          <div className="text-[11px] text-slate-500 font-medium">
                            {item.department} • {item.year ? `Year ${item.year}` : 'Mentor'}
                          </div>
                        )}

                        {item.skills && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {item.skills.map((s: string, sIdx: number) => (
                              <span
                                key={sIdx}
                                className="text-[10px] bg-white border border-indigo-200 text-indigo-700 px-1.5 py-0.2 rounded"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0 text-xs shadow-sm">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-2 text-indigo-600 text-xs font-semibold p-2">
              <div className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></div>
              <span>Querying Mohan Babu University database...</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggestion Chips */}
        <div className="px-4 py-2 bg-white border-t border-slate-100 flex items-center space-x-2 overflow-x-auto text-[11px] text-slate-600">
          <span className="font-semibold text-slate-400 shrink-0">Try:</span>
          {sampleQueries.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(q)}
              className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 transition"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything or search MBU students (e.g. Find 4th year CSE Java developers)..."
              className="flex-1 px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm shadow-md transition disabled:opacity-50 flex items-center gap-1"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
