import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, CheckCircle2 } from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../config/api';

const QUICK_PROMPTS = [
  'Schedule work review today at 7 pm for 1 hour alert 15 min before',
  'Add daily workout at 6:30 am for 45 min notify 10 min before',
  "What's my schedule today?",
  'Summarize my progress',
];

const getLocalDateKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const AIAssistant = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hi — tell me what to schedule (for example, "Schedule reading today at 8 pm for 30 min alert 10 min before") or ask for your summary.',
      action: null,
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setSending(true);

    try {
      const res = await fetch(`${API_BASE_URL}/assistant/chat`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ message: text, dateKey: getLocalDateKey() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not process request.');

      setMessages((prev) => [...prev, { role: 'bot', text: data.reply || 'Done.', action: data.action || null }]);
      if (data.action) {
        window.dispatchEvent(new CustomEvent('studyhub:data-updated', { detail: data.action }));
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'bot', text: err.message || 'Request failed.', action: null }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white text-xs font-semibold shadow-[0_12px_30px_-6px_rgba(79,70,229,0.6)] hover:scale-105 transition-all animate-float"
          aria-label="Open Assistant"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Assistant</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-x-3 bottom-3 sm:left-auto sm:right-5 sm:bottom-5 z-50 sm:w-[380px] h-[520px] max-h-[82vh] rounded-2xl overflow-hidden flex flex-col glass-card shadow-2xl animate-fade-in">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-[#262a33] flex items-center justify-between shrink-0">
            <div>
              <p className="text-[13px] font-semibold text-gray-900 dark:text-white">DayFlow Assistant</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">Schedule tasks in plain English</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-md text-gray-400 hover:bg-gray-100 dark:hover:bg-[#1f242e]"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#f7f8fa] dark:bg-[#0f1217]">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                      : 'bg-white dark:bg-[#14171c] text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-[#262a33]'
                  }`}
                >
                  {m.text}
                  {m.action && (
                    <div className="mt-1.5 pt-1.5 border-t border-gray-100 dark:border-[#262a33] inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                      Added to {m.action.type}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && <p className="text-[11px] text-gray-400">Working...</p>}
            <div ref={endRef} />
          </div>

          <div className="px-3 py-2 border-t border-gray-200 dark:border-[#262a33] flex gap-1.5 overflow-x-auto shrink-0">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="shrink-0 text-[11px] px-2.5 py-1 rounded-md border border-gray-200 dark:border-[#262a33] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1f242e]"
              >
                {q.length > 26 ? `${q.slice(0, 26)}…` : q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 border-t border-gray-200 dark:border-[#262a33] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Schedule something...'
              className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-[#303642] bg-white dark:bg-[#1a1e26] text-xs text-gray-900 dark:text-white outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="w-9 h-9 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 flex items-center justify-center disabled:opacity-40 shrink-0"
              aria-label="Send"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AIAssistant;
