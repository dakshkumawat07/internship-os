import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Send, Sparkles, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  notice?: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'I am Assay, your InternshipOS guide. Ask about the deterministic scoring model, how to close CORE skill gaps, or what evidence to build next.',
};

function getQuickPrompts(pathname: string): string[] {
  if (pathname.startsWith('/app/evidence')) {
    return [
      'How is PracticalDepth calculated?',
      'Why do duplicate URLs merge?',
      'How should I describe a team hackathon?',
    ];
  }
  if (pathname.startsWith('/app/action-plan')) {
    return [
      'Which skill gap should I close first?',
      'Suggest a strong backend project idea',
      'How do I clear a CORE gate below 40?',
    ];
  }
  if (pathname.startsWith('/app/progress')) {
    return [
      'Why are past assessments immutable?',
      'How does recency decay work?',
      'What raises my readiness tier?',
    ];
  }
  return [
    'How is my EvidenceScore calculated?',
    'Why are certificates capped at 40?',
    'What should I build next?',
  ];
}

export function AIAssistantWidget() {
  const { pathname } = useLocation();
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const quickPrompts = useMemo(() => getQuickPrompts(pathname), [pathname]);

  useEffect(() => {
    if (!open || status) return;
    api
      .getAssistantStatus()
      .then((res) => setStatus({ configured: res.configured, model: res.model }))
      .catch(() => {});
  }, [open, status]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (typeof endRef.current?.scrollIntoView === 'function') {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, open]);

  const sendMessage = async (rawText: string) => {
    const content = rawText.trim();
    if (!content || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await api.chatAssistant({
        messages: apiMessages,
        context: {
          pagePath: pathname,
          ...(profile?.targetRole?.name ? { targetRole: profile.targetRole.name } : {}),
        },
      });

      setStatus({ configured: res.mode === 'live', model: res.model });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          notice: res.notice,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: 'Unable to reach the assistant right now. Please try again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      {/* Animated liquid-glass chat panel */}
      {open ? (
        <section
          aria-label="Assay AI assistant"
          className="ios-ai-panel ios-liquid-glass flex h-[70vh] max-h-[520px] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg shadow-float sm:h-[480px] sm:w-[364px]"
        >
          {/* Header */}
          <div className="ios-liquid-glass-dark flex items-center justify-between gap-3 px-4 py-3 text-ink-on-dark">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-accent/60 bg-accent/20 text-accent">
                <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-medium leading-tight">Assay AI</h2>
                <p className="ios-numeric text-[11px] text-ink-on-dark-muted">
                  {status?.configured ? `FreeAI · ${status.model}` : 'Advisory guide'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="flex h-9 w-9 items-center justify-center rounded-sm text-ink-on-dark-muted transition-colors hover:bg-primary hover:text-ink-on-dark"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`ios-ai-msg flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={[
                    'max-w-[88%] whitespace-pre-wrap rounded-md px-3.5 py-2.5 text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-primary text-ink-on-dark'
                      : 'border border-border-default bg-surface-raised/90 font-body text-ink-primary',
                  ].join(' ')}
                >
                  {msg.content}
                </div>
                {msg.notice ? (
                  <p className="mt-1 px-1 text-[11px] text-ink-muted">{msg.notice}</p>
                ) : null}
              </div>
            ))}

            {sending ? (
              <div className="ios-ai-msg flex items-start">
                <div
                  className="flex items-center gap-1.5 rounded-md border border-border-default bg-surface-raised/90 px-3.5 py-3"
                  aria-label="Thinking"
                >
                  <span className="ios-ai-dot h-2 w-2 rounded-full bg-accent" />
                  <span className="ios-ai-dot h-2 w-2 rounded-full bg-accent" />
                  <span className="ios-ai-dot h-2 w-2 rounded-full bg-accent" />
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          {/* 20. Horizontal Chip Scroller with edge fade mask */}
          {messages.length <= 2 ? (
            <div className="ios-chip-scroller border-t border-border-default/70 bg-surface/60 px-3 py-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(prompt)}
                  className="ios-dock-item shrink-0 whitespace-nowrap rounded-sm border border-border-strong/70 bg-surface-raised/80 px-2.5 py-1 text-left text-xs font-ui text-ink-secondary transition-colors hover:border-accent hover:text-ink-primary"
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : null}

          {/* Input composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border-default bg-surface-raised/85 px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about readiness, skills, or projects..."
              aria-label="Ask Assay AI"
              maxLength={2000}
              className="min-h-[40px] flex-1 rounded-sm border border-border-default bg-surface-sunken px-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-accent bg-btn-accent text-ink-on-dark transition-colors hover:bg-btn-accent-hover disabled:border-border-strong disabled:bg-disabled-bg disabled:text-disabled-text"
            >
              <Send className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </form>
        </section>
      ) : null}

      {/* Floating animated AI button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close AI assistant' : 'Open Assay AI assistant'}
        aria-expanded={open}
        className="ios-ai-fab ios-liquid-glass-dark ios-liquid-sheen group relative flex h-14 items-center gap-2.5 rounded-full border border-accent/60 px-4 text-ink-on-dark shadow-float"
      >
        {!open ? (
          <span
            aria-hidden="true"
            className="ios-ai-orb-pulse pointer-events-none absolute inset-0 rounded-full border border-accent/70"
          />
        ) : null}
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-accent text-ink-on-dark transition-transform duration-300 group-hover:rotate-12">
          {open ? (
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </span>
        <span className="relative hidden font-ui text-sm font-medium pr-1 sm:inline">
          {open ? 'Close' : 'Assay AI'}
        </span>
      </button>
    </div>
  );
}
