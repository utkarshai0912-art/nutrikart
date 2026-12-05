import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, ShoppingBag, UserCheck, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { trackEvent } from '../../lib/analytics';
import { apiFetch } from '../../lib/api';
import { formatInr } from '../../lib/format';
import { Link } from '../../lib/router';
import { Button } from '../ui/Primitives';

interface RecommendedCard {
  id: string;
  slug: string;
  name: string;
  brandName: string;
  defaultVariantId: string;
  sizeLabel: string;
  salePricePaise: number;
  stockQuantity: number;
  imageUrl: string;
}

interface ChatMsg {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  products?: RecommendedCard[];
  suggestedActions?: string[];
  handoffSuggested?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Help me find the right protein.',
  'Show me products under ₹2,000.',
  'Compare two supplements.',
  'Find creatine products.',
  'Track my order.',
  'Help me choose products for my fitness goal.',
];

export function AIChatWidget({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { addItem } = useCart();
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Ask about NutriKart proteins, creatine, budget options in INR, store policies, or your signed-in orders.',
      suggestedActions: SUGGESTED_PROMPTS.slice(0, 3),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [consentToLog, setConsentToLog] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadSummary, setLeadSummary] = useState('');
  const [leadConsent, setLeadConsent] = useState(false);
  const [leadHoneypot, setLeadHoneypot] = useState('');
  const leadRenderedAt = useRef<number>(Date.now());
  const [leadFeedback, setLeadFeedback] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, showLeadForm]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const resp = await apiFetch<{
        conversationId: string | null;
        reply: string;
        products: RecommendedCard[];
        suggestedActions: string[];
        handoffSuggested?: boolean;
      }>('/api/ai/chat', {
        method: 'POST',
        bodyJson: {
          conversationId,
          message: trimmed,
          consentToLog,
        },
      });
      if (resp.conversationId) setConversationId(resp.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: resp.reply,
          products: resp.products,
          suggestedActions: resp.suggestedActions,
          handoffSuggested: resp.handoffSuggested,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to reach assistant right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadFeedback(null);
    try {
      await apiFetch('/api/ai/lead-capture', {
        method: 'POST',
        bodyJson: {
          conversationId,
          fullName: leadName,
          email: leadEmail || undefined,
          phone: leadPhone || undefined,
          inquirySummary: leadSummary || 'Requested supplement & order assistance',
          consentCaptured: leadConsent,
          requestHumanHandoff: true,
          website: leadHoneypot,
          formRenderedAt: leadRenderedAt.current,
        },
      });
      setLeadFeedback('Callback request saved. Our team will reach out during support hours (Mon–Sat, 10 AM – 7 PM).');
      setShowLeadForm(false);
      setLeadName('');
      setLeadEmail('');
      setLeadPhone('');
      setLeadSummary('');
      setLeadConsent(false);
    } catch (err) {
      setLeadFeedback(err instanceof Error ? err.message : 'Could not submit request.');
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => {
            trackEvent('ai_chat_opened', window.location.pathname);
            onOpenChange(true);
          }}
          aria-label="Open NutriKart AI Shopping Assistant"
          className="nk-btn fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-30 flex items-center gap-2 px-3.5 min-h-[44px] rounded-full bg-[#111111] text-white shadow-xl border border-[#1E604A]/50 hover:bg-[#1E604A] hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
        >
          <span className="w-7 h-7 rounded-full bg-[#1E604A] text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </span>
          <span className="text-xs font-bold tracking-wide pr-1 whitespace-nowrap">NutriKart AI</span>
        </button>
      )}

      {open && (
        <aside
          aria-label="NutriKart AI Shopping Assistant"
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[410px] h-[min(640px,calc(100vh-2rem))] bg-white border border-[#E5E5E5] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="bg-[#1E604A] text-white px-4 py-3.5 flex items-center justify-between border-b border-[#164837]">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-white text-[#1E604A] flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold leading-tight">NutriKart AI Shopping Assistant</h2>
                <p className="text-[11px] text-white/80">Catalog-grounded · Dietary guidance only</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close AI Assistant"
              className="p-1.5 rounded-lg text-neutral-300 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-2 bg-[#F6F7F5] border-b border-black/10 flex items-center justify-between gap-2 text-[11px] text-[#111315]">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={consentToLog}
                onChange={(e) => setConsentToLog(e.target.checked)}
                className="accent-[#111315]"
              />
              <span>Save chat for support follow-up</span>
            </label>
            <button
              type="button"
              onClick={() => setShowLeadForm((v) => !v)}
              className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Human Support
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void sendMessage(p)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-[#F6F7F5] border border-black/10 hover:border-[#111315] text-[#111315] font-medium cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-[#111315] text-white rounded-br-sm'
                      : 'bg-[#F6F7F5] text-[#111315] border border-black/10 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>

                {m.products && m.products.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {m.products.map((prod) => (
                      <div
                        key={prod.id}
                        className="flex items-center gap-2.5 p-2 rounded-xl border border-black/10 bg-white"
                      >
                        <img
                          src={prod.imageUrl}
                          alt={`${prod.brandName} ${prod.name} (${prod.sizeLabel})`}
                          loading="lazy"
                          decoding="async"
                          width={48}
                          height={48}
                          className="w-12 h-12 rounded-lg bg-white border border-black/8 object-contain p-1 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/product/${prod.slug}`}
                            onClick={() => onOpenChange(false)}
                            className="text-xs font-semibold text-[#111315] hover:underline block truncate"
                          >
                            {prod.name}
                          </Link>
                          <p className="text-[11px] text-[#525860]">
                            {prod.brandName} · {prod.sizeLabel} ·{' '}
                            <strong className="text-[#111315] tabular-nums">
                              {formatInr(prod.salePricePaise)}
                            </strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={prod.stockQuantity <= 0}
                          onClick={() => void addItem(prod.defaultVariantId, 1)}
                          aria-label={`Add ${prod.name} to cart`}
                          className="p-2 rounded-lg bg-[#1E604A] text-white hover:bg-[#164837] disabled:opacity-40 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {m.handoffSuggested && (
                  <button
                    type="button"
                    onClick={() => setShowLeadForm(true)}
                    className="mt-1.5 text-[11px] font-semibold text-[#111315] underline cursor-pointer"
                  >
                    Request Human Support Callback
                  </button>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F6F7F5] text-xs text-[#525860]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#111315] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#111315] animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#111315] animate-bounce [animation-delay:0.3s]" />
              </div>
            )}

            {leadFeedback && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                {leadFeedback}
              </div>
            )}

            {showLeadForm && (
              <form
                onSubmit={handleLeadSubmit}
                className="p-3 rounded-xl border border-black/15 bg-[#F6F7F5] space-y-2"
              >
                <p className="text-xs font-bold text-[#111315]">Request Human Support / CRM Follow-Up</p>
                <div className="sr-only" aria-hidden="true">
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={leadHoneypot}
                    onChange={(e) => setLeadHoneypot(e.target.value)}
                  />
                </div>
                <input
                  required
                  type="text"
                  placeholder="Your full name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-black/10 rounded-lg"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    placeholder="Email"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-black/10 rounded-lg"
                  />
                  <input
                    type="tel"
                    placeholder="10-digit mobile"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-black/10 rounded-lg"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="How can our team help?"
                  value={leadSummary}
                  onChange={(e) => setLeadSummary(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-black/10 rounded-lg"
                />
                <label className="flex items-start gap-2 text-[11px] text-[#111315] cursor-pointer">
                  <input
                    required
                    type="checkbox"
                    checked={leadConsent}
                    onChange={(e) => setLeadConsent(e.target.checked)}
                    className="mt-0.5 accent-[#111315]"
                  />
                  <span>I consent to NutriKart storing my contact details to respond to this inquiry.</span>
                </label>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" className="flex-1">
                    Submit Request
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowLeadForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 border-t border-black/10 bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about protein, budget, or orders..."
              aria-label="Message AI assistant"
              className="flex-1 h-10 px-3.5 text-xs bg-[#F6F7F5] border border-black/10 rounded-xl focus:outline-none focus:bg-white focus:border-[#111315]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#1E604A] text-white hover:bg-[#164837] disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
