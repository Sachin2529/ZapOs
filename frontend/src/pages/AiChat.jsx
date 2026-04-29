import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  Bot, Send, User, Loader2, Copy, Check,
  Package, TrendingUp, ShoppingCart, Users,
  ChevronDown, ChevronUp, Plus, Zap,
  AlertTriangle, RefreshCw, MessageSquare, Sparkles, PanelLeft,
  Pencil, Trash2, X, Check as CheckIcon,
  Terminal, Wifi, WifiOff, ChevronRight, Circle,
  Mic, Square
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const LS_KEY = 'zapos_ai_conversations';

let _msgId = 0;
const nextId = () => ++_msgId;

// ─── Ollama Status Banner ─────────────────────────────────────────────────────
function OllamaStatusBanner({ onStatusChange }) {
  const [status, setStatus] = useState(null); // null=loading, 'ok', 'offline', 'no-model'
  const [modelName, setModelName] = useState('qwen3:4b');
  const [expanded, setExpanded] = useState(false);
  const [checking, setChecking] = useState(false);

  const check = useCallback(async (showSpinner = false) => {
    if (showSpinner) setChecking(true);
    try {
      const res = await fetch(`${API_BASE}/api/ai/status`, { signal: AbortSignal.timeout(6000) });
      const json = await res.json();
      const d = json.data || {};
      setModelName(d.model || 'qwen3:4b');
      if (!d.ollamaOnline) { setStatus('offline'); onStatusChange?.('offline'); }
      else if (!d.modelAvailable) { setStatus('no-model'); onStatusChange?.('no-model'); }
      else { setStatus('ok'); onStatusChange?.('ok'); }
    } catch {
      setStatus('offline');
      onStatusChange?.('offline');
    } finally {
      setChecking(false);
    }
  }, [onStatusChange]);

  useEffect(() => {
    check();
    const t = setInterval(() => check(), 30000);
    return () => clearInterval(t);
  }, [check]);

  if (status === null || status === 'ok') return null;

  const isOffline = status === 'offline';
  const steps = isOffline
    ? [
        { cmd: 'ollama serve', desc: 'Start the Ollama server' },
        { cmd: `ollama pull ${modelName}`, desc: 'Pull the AI model' },
      ]
    : [{ cmd: `ollama pull ${modelName}`, desc: `Pull the model (takes a few minutes)` }];

  return (
    <div className="mx-4 mt-3 rounded-xl border border-orange-200 bg-orange-50 text-orange-900 overflow-hidden">
      <button
        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left hover:bg-orange-100/50 transition-colors"
        onClick={() => setExpanded(e => !e)}
      >
        <WifiOff className="w-4 h-4 shrink-0 text-orange-600" />
        <span className="text-sm font-semibold flex-1">
          {isOffline ? 'Ollama is not running' : `Model "${modelName}" not found`}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={e => { e.stopPropagation(); check(true); }}
            className="text-[11px] text-orange-600 hover:text-orange-800 flex items-center gap-1"
          >
            {checking ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Retry
          </button>
          <ChevronDown className={`w-4 h-4 text-orange-500 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-orange-200/60 pt-3">
          <p className="text-xs text-orange-700">
            {isOffline
              ? 'Ollama must be running locally for AI to work. Open a terminal and run:'
              : `The model isn't downloaded yet. Run this command in a terminal:`}
          </p>
          <div className="space-y-2">
            {steps.map((s, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-orange-200 text-orange-800 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                <div className="space-y-1">
                  <code className="block font-mono text-xs bg-orange-100 border border-orange-200 px-2.5 py-1.5 rounded-lg text-orange-900">
                    <Terminal className="w-3 h-3 inline mr-1.5 opacity-60" />{s.cmd}
                  </code>
                  <p className="text-[10px] text-orange-600">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-orange-500">
            Download Ollama at <span className="font-mono font-semibold">ollama.com</span> if not installed.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Processing Steps Indicator ───────────────────────────────────────────────
function ProcessingSteps() {
  const [step, setStep] = useState(0);
  const steps = [
    { label: 'Connecting to AI', icon: Wifi },
    { label: 'Processing request', icon: Bot },
    { label: 'Generating response', icon: Sparkles },
  ];
  useEffect(() => {
    const t = setInterval(() => setStep(s => (s + 1) % steps.length), 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex gap-2.5">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
        <Bot className="w-3.5 h-3.5 text-primary" />
      </div>
      <div className="bg-card border border-border/60 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm space-y-1.5">
        {steps.map((s, i) => {
          const Icon = s.icon;
          const done = i < step;
          const active = i === step;
          return (
            <div key={i} className={`flex items-center gap-2 text-xs transition-all ${done ? 'text-primary' : active ? 'text-foreground' : 'text-muted-foreground/40'}`}>
              {done
                ? <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                : active
                  ? <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  : <Circle className="w-3 h-3 shrink-0" />
              }
              <span className={`font-medium ${active ? '' : 'opacity-60'}`}>{s.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── localStorage helpers ─────────────────────────────────────────────────────
function loadConversations() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
function saveConversations(convs) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(convs)); } catch { }
}

// ─── Suggested prompts ────────────────────────────────────────────────────────
const SUGGESTED_PROMPTS = [
  { icon: TrendingUp, label: "Today's Revenue", desc: 'How much did we make today?', prompt: "What is today's revenue and how many sales did we make?", color: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/50', iconColor: 'text-emerald-600' },
  { icon: AlertTriangle, label: 'Low Stock Alert', desc: 'Items below threshold', prompt: 'Show me all products that are running low on stock.', color: 'from-orange-500/10 to-orange-500/5 border-orange-500/20 hover:border-orange-500/50', iconColor: 'text-orange-500' },
  { icon: ShoppingCart, label: 'Top Products', desc: 'Best sellers this month', prompt: 'What are our top 5 best-selling products this month?', color: 'from-violet-500/10 to-violet-500/5 border-violet-500/20 hover:border-violet-500/50', iconColor: 'text-violet-600' },
  { icon: Users, label: 'Best Customers', desc: 'Top buyers by total spend', prompt: 'Who are our top 10 customers by spending?', color: 'from-pink-500/10 to-pink-500/5 border-pink-500/20 hover:border-pink-500/50', iconColor: 'text-pink-600' },
  { icon: Package, label: 'Full Inventory', desc: 'See all products', prompt: 'Show me the full inventory list.', color: 'from-blue-500/10 to-blue-500/5 border-blue-500/20 hover:border-blue-500/50', iconColor: 'text-blue-600' },
  { icon: Zap, label: 'Quick Summary', desc: 'Business snapshot', prompt: 'Give me a complete business summary with revenue, stock, and customers.', color: 'from-amber-500/10 to-amber-500/5 border-amber-500/20 hover:border-amber-500/50', iconColor: 'text-amber-600' },
];

// ─── Tool meta ────────────────────────────────────────────────────────────────
const TOOL_META = {
  get_summary: { label: 'Business Summary', icon: TrendingUp, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  get_inventory: { label: 'Inventory', icon: Package, color: 'text-blue-700 bg-blue-50 border-blue-200' },
  get_low_stock: { label: 'Low Stock Check', icon: AlertTriangle, color: 'text-orange-700 bg-orange-50 border-orange-200' },
  get_sales: { label: 'Sales Data', icon: ShoppingCart, color: 'text-violet-700 bg-violet-50 border-violet-200' },
  get_customers: { label: 'Customers', icon: Users, color: 'text-pink-700 bg-pink-50 border-pink-200' },
  search_products: { label: 'Product Search', icon: Package, color: 'text-blue-700 bg-blue-50 border-blue-200' },
  update_stock: { label: 'Stock Update', icon: RefreshCw, color: 'text-amber-700 bg-amber-50 border-amber-200' },
  get_top_products: { label: 'Top Products', icon: Zap, color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
};

// ─── Tool Card ────────────────────────────────────────────────────────────────
function ToolCard({ tool, result }) {
  const [open, setOpen] = useState(false);
  const meta = TOOL_META[tool] || { label: tool, icon: Zap, color: 'text-gray-700 bg-gray-50 border-gray-200' };
  const Icon = meta.icon;
  return (
    <div className={`rounded-lg border overflow-hidden text-xs ${meta.color}`}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2 px-3 py-1.5 hover:opacity-75 transition-opacity">
        <Icon className="w-3 h-3 shrink-0" />
        <span className="font-semibold uppercase tracking-wide text-[10px]">{meta.label}</span>
        <span className="ml-auto opacity-60">{open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}</span>
      </button>
      {open && (
        <pre className="px-3 pb-2 text-[10px] leading-relaxed opacity-75 overflow-auto max-h-44 font-mono whitespace-pre-wrap">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function Message({ msg }) {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === 'user';

  const handleCopy = () => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderText = (text) =>
    text.split('\n').map((line, i) => {
      line = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      line = line.replace(/`(.+?)`/g, '<code class="bg-muted/80 px-1 py-0.5 rounded text-[11px] font-mono">$1</code>');
      if (line.match(/^[-•]\s/))
        line = `<span class="flex gap-2 ml-2"><span class="text-primary shrink-0 mt-0.5">•</span><span>${line.replace(/^[-•]\s/, '')}</span></span>`;
      return <span key={i} className="block"><span dangerouslySetInnerHTML={{ __html: line || '&nbsp;' }} /></span>;
    });

  if (isUser) {
    return (
      <div className="flex justify-end gap-2.5">
        <div className="max-w-[82%] sm:max-w-[72%]">
          <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed shadow-sm">{msg.content}</div>
        </div>
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
          <User className="w-3.5 h-3.5 text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5 group">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
        <Bot className="w-3.5 h-3.5 text-primary" />
      </div>
      <div className="flex flex-col gap-1.5 min-w-0 max-w-[85%] sm:max-w-[80%]">
        {msg.toolsUsed?.length > 0 && (
          <div className="flex flex-col gap-1">
            {msg.toolsUsed.map((t, i) => <ToolCard key={i} tool={t.tool} result={t.result} />)}
          </div>
        )}
        {msg.content && (
          <div>
            <div className={`rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm leading-relaxed shadow-sm border ${msg.error ? 'bg-destructive/5 border-destructive/20 text-destructive' : 'bg-card border-border/60'}`}>
              {msg.error
                ? <div className="flex items-start gap-2"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /><span>{msg.content}</span></div>
                : renderText(msg.content)}
            </div>
            <div className="flex items-center gap-3 mt-1 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={handleCopy} className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
              {msg.processingMs && <span className="text-[10px] text-muted-foreground">{(msg.processingMs / 1000).toFixed(1)}s</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="flex gap-2.5">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
        <Bot className="w-3.5 h-3.5 text-primary" />
      </div>
      <div className="bg-card border border-border/60 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map(i => (
            <span key={i} className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: `${i * 0.18}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Conversation Row (with rename + delete) ──────────────────────────────────
function ConvRow({ conv, isActive, onSelect, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(conv.title);
  const inputRef = useRef(null);

  const startEdit = (e) => { e.stopPropagation(); setDraft(conv.title); setEditing(true); setTimeout(() => inputRef.current?.focus(), 50); };
  const confirmEdit = () => { if (draft.trim()) onRename(conv.id, draft.trim()); setEditing(false); };
  const cancelEdit = () => setEditing(false);

  return (
    <div
      onClick={() => !editing && onSelect(conv.id)}
      className={`group relative flex items-start gap-2 w-full px-3 py-2.5 rounded-lg cursor-pointer transition-all ${isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/80'}`}
    >
      <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-60" />
      <div className="flex-1 min-w-0">
        {editing ? (
          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
            <input
              ref={inputRef}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') confirmEdit(); if (e.key === 'Escape') cancelEdit(); }}
              className="flex-1 bg-background text-foreground text-xs px-2 py-0.5 rounded border border-border outline-none w-full"
            />
            <button onClick={confirmEdit} className="shrink-0 p-0.5 text-emerald-500 hover:text-emerald-600"><CheckIcon className="w-3.5 h-3.5" /></button>
            <button onClick={cancelEdit} className="shrink-0 p-0.5 text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
          </div>
        ) : (
          <>
            <p className="text-[13px] font-medium truncate leading-tight">{conv.title}</p>
            <p className={`text-[10px] mt-0.5 ${isActive ? 'opacity-60' : 'text-muted-foreground/70'}`}>
              {conv.messageCount} {conv.messageCount === 1 ? 'msg' : 'msgs'} · {conv.updatedAt ? new Date(conv.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
            </p>
          </>
        )}
      </div>
      {/* Action buttons — only show on hover, not editing */}
      {!editing && (
        <div className={`flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0`}>
          <button
            onClick={startEdit}
            className={`p-1 rounded hover:bg-black/10 ${isActive ? 'text-primary-foreground/70 hover:text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <Pencil className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(conv.id); }}
            className={`p-1 rounded hover:bg-black/10 ${isActive ? 'text-primary-foreground/70 hover:text-destructive' : 'text-muted-foreground hover:text-destructive'}`}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── History Panel ────────────────────────────────────────────────────────────
function HistoryPanel({ conversations, activeId, onSelect, onNew, onRename, onDelete, onClose }) {
  return (
    <div className="flex flex-col h-full bg-background">
      <div className="px-4 pt-4 pb-3 border-b border-border/60">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Chat History</p>
        <Button onClick={() => { onNew(); onClose?.(); }} className="w-full gap-2 text-sm" size="sm">
          <Plus className="w-3.5 h-3.5" /> New Chat
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="px-2 py-2 space-y-0.5">
          {conversations.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-8">No chats yet</p>
          )}
          {conversations.map(conv => (
            <ConvRow
              key={conv.id}
              conv={conv}
              isActive={activeId === conv.id}
              onSelect={(id) => { onSelect(id); onClose?.(); }}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </div>
      </ScrollArea>
      {conversations.length > 0 && (
        <div className="px-4 py-2 border-t border-border/40">
          <button
            onClick={() => { if (window.confirm('Clear all chat history?')) { onDelete('__ALL__'); } }}
            className="w-full text-xs text-muted-foreground hover:text-destructive transition-colors py-1.5 flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3 h-3" />
            Clear all history
          </button>
        </div>
      )}
      <div className="p-3 border-t border-border/60">
        <div className="rounded-lg bg-primary/5 border border-primary/10 px-3 py-2.5">
          <div className="flex items-center gap-2 mb-0.5">
            <Sparkles className="w-3 h-3 text-primary" />
            <span className="text-[11px] font-semibold">ZapOs AI</span>
          </div>
          <p className="text-[10px] text-muted-foreground">Local & Private · Ollama</p>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AiChat() {
  const [conversations, setConversations] = useState(() => loadConversations());
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        await handleTranscription(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Mic error:', err);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const handleTranscription = async (blob) => {
    setIsTranscribing(true);
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'recording.webm');
      const res = await fetch(`${API_BASE}/api/ai/transcribe`, {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (json.success && json.data.text) {
        setInput(prev => (prev.trim() ? prev + ' ' + json.data.text.trim() : json.data.text.trim()));
      }
    } catch (err) {
      console.error('Transcription error:', err);
    } finally {
      setIsTranscribing(false);
      textareaRef.current?.focus();
    }
  };

  // Persist whenever conversations change
  useEffect(() => { saveConversations(conversations); }, [conversations]);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => { scrollToBottom(); }, [messages, loading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 160)}px`; }
  }, [input]);

  const createNewConversation = useCallback(() => {
    const id = `conv_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const conv = { id, title: 'New Chat', messageCount: 0, messages: [], createdAt: Date.now(), updatedAt: Date.now() };
    setConversations(prev => [conv, ...prev]);
    setActiveConvId(id);
    setMessages([]);
    return id;
  }, []);

  // Restore last active conversation on mount
  useEffect(() => {
    const saved = loadConversations();
    if (saved.length > 0) {
      setActiveConvId(saved[0].id);
      setMessages(saved[0].messages || []);
    } else {
      createNewConversation();
    }
  }, []);

  const selectConversation = (id) => {
    const conv = conversations.find(c => c.id === id);
    if (conv) { setActiveConvId(id); setMessages(conv.messages || []); }
  };

  const renameConversation = (id, newTitle) => {
    setConversations(prev => prev.map(c => c.id === id ? { ...c, title: newTitle } : c));
  };

  const deleteConversation = (id) => {
    if (id === '__ALL__') {
      setConversations([]);
      setActiveConvId(null);
      setMessages([]);
      saveConversations([]);
      return;
    }
    setConversations(prev => {
      const next = prev.filter(c => c.id !== id);
      if (id === activeConvId) {
        if (next.length > 0) { setActiveConvId(next[0].id); setMessages(next[0].messages || []); }
        else { setActiveConvId(null); setMessages([]); }
      }
      return next;
    });
  };

  const sendMessage = async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    let convId = activeConvId;
    if (!convId) { convId = createNewConversation(); }

    const userMsg = { id: nextId(), role: 'user', content: trimmed };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    const isFirst = messages.length === 0;
    setConversations(prev => prev.map(c =>
      c.id === convId ? { ...c, title: isFirst ? trimmed.slice(0, 44) + (trimmed.length > 44 ? '…' : '') : c.title, messageCount: c.messageCount + 1, updatedAt: Date.now() } : c
    ));

    try {
      const history = newMessages.slice(-20).map(m => ({ role: m.role, content: m.content }));
      const res = await fetch(`${API_BASE}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, history: history.slice(0, -1) }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        const code = json.error?.code;
        const model = json.error?.model || 'qwen3:4b';
        const errMsg =
          code === 'OLLAMA_OFFLINE'   ? '⚠️ Ollama is not running. Open a terminal and run `ollama serve`, then retry.' :
          code === 'MODEL_NOT_FOUND'  ? `⚠️ Model not found. Run \`ollama pull ${model}\` in a terminal to download it.` :
          code === 'TIMEOUT'          ? '⏱️ The AI took too long to respond. Try a shorter question, or the model may still be loading.' :
          (json.error?.message || 'Something went wrong. Please try again.');
        const errMessage = { id: nextId(), role: 'assistant', content: errMsg, error: true };
        const updated = [...newMessages, errMessage];
        setMessages(updated);
        setConversations(prev => prev.map(c => c.id === convId ? { ...c, messages: updated, messageCount: c.messageCount + 1, updatedAt: Date.now() } : c));
        return;
      }

      const { reply, toolsUsed, processingMs } = json.data;
      const aiMsg = { id: nextId(), role: 'assistant', content: reply, toolsUsed, processingMs };
      const updated = [...newMessages, aiMsg];
      setMessages(updated);
      setConversations(prev => prev.map(c => c.id === convId ? { ...c, messages: updated, messageCount: c.messageCount + 1, updatedAt: Date.now() } : c));

    } catch {
      const errMessage = { id: nextId(), role: 'assistant', content: 'Network error. Please check your connection.', error: true };
      setMessages(prev => [...prev, errMessage]);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-4 h-12 border-b border-border/60 bg-card/60 backdrop-blur-md shrink-0">
        <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
          <SheetTrigger asChild>
            <button className="flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" title="Chat history">
              <PanelLeft className="w-4 h-4" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72 bg-background border-r border-border/60">
            <HistoryPanel
              conversations={conversations}
              activeId={activeConvId}
              onSelect={selectConversation}
              onNew={createNewConversation}
              onRename={renameConversation}
              onDelete={deleteConversation}
              onClose={() => setHistoryOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold leading-none">ZapOs AI</h1>
            <p className="text-[9px] text-muted-foreground mt-0.5 hidden sm:block truncate max-w-[200px]">
              {activeConvId ? conversations.find(c => c.id === activeConvId)?.title || 'Your POS assistant' : 'Your POS assistant'}
            </p>
          </div>
        </div>

        <button
          onClick={() => { createNewConversation(); }}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted px-2.5 py-1.5 rounded-lg transition-colors shrink-0"
          title="New conversation"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:block font-medium">New Chat</span>
        </button>

        <Badge variant="outline" className="hidden sm:flex text-[9px] py-0 h-5 font-bold text-emerald-600 border-emerald-200 bg-emerald-50 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1" />
          Admin
        </Badge>
      </div>

      {/* ── Ollama Status Banner ── */}
      <OllamaStatusBanner />

      {/* ── Messages / Empty ── */}
      <ScrollArea className="flex-1">
        <div className="px-4 py-6 sm:px-8">
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] text-center px-4">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/20 flex items-center justify-center shadow-lg">
                  <Bot className="w-9 h-9 text-primary" />
                </div>
                <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-background flex items-center justify-center">
                  <Sparkles className="w-2.5 h-2.5 text-white" />
                </div>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">Your POS AI Assistant</h2>
              <p className="text-sm text-muted-foreground max-w-md mb-8 leading-relaxed">
                Ask anything about your business — inventory, sales, revenue, customers. I can also make live changes like updating stock.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full max-w-2xl">
                {SUGGESTED_PROMPTS.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(s.prompt)}
                    disabled={loading}
                    className={`group flex items-start gap-3 p-3.5 rounded-xl border bg-gradient-to-br text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50 ${s.color}`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0 shadow-sm">
                      <s.icon className={`w-4 h-4 ${s.iconColor}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{s.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{s.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground mt-6">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary/40 mr-1 mb-0.5" />
                Type a question or click a card · Chat history saved locally
              </p>
            </div>
          ) : (
            <div className="space-y-5 max-w-3xl mx-auto">
              {messages.map(msg => <Message key={msg.id} msg={msg} />)}
              {loading && <ProcessingSteps />}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* ── Input Bar ── */}
      <div className="border-t border-border/60 bg-card/60 backdrop-blur-md px-4 py-3 sm:px-8 shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-2 bg-background border border-border/80 rounded-xl px-4 py-3 shadow-sm focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10 transition-all">
            {isRecording ? (
              <div className="flex-1 flex items-center gap-3 px-2 h-10">
                <div className="flex items-center gap-1.5 cursor-default">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-sm font-medium text-red-500 w-12">
                    {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                  </span>
                </div>
                <div className="flex-1 flex gap-1 items-center opacity-70">
                   {[...Array(5)].map((_, i) => (
                     <div key={i} className="w-1 bg-red-400 rounded-full animate-pulse" style={{ height: `${Math.random() * 10 + 4}px`, animationDelay: `${i * 0.15}s` }} />
                   ))}
                </div>
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isTranscribing ? "Transcribing audio..." : "Ask about inventory, sales, customers… or give a command"}
                rows={1}
                disabled={loading || isTranscribing}
                className="flex-1 bg-transparent resize-none outline-none text-sm placeholder:text-muted-foreground/50 leading-relaxed max-h-40 disabled:opacity-40 py-0"
              />
            )}
            
            <div className="flex items-center gap-1.5 shrink-0">
              {isRecording ? (
                <Button onClick={stopRecording} size="sm" variant="destructive" className="h-8 w-8 rounded-lg shrink-0 p-0 shadow-sm">
                  <Square className="w-3.5 h-3.5 fill-current" />
                </Button>
              ) : (
                <Button 
                  onClick={startRecording} 
                  disabled={loading || isTranscribing}
                  size="sm" 
                  variant="ghost" 
                  className={`h-8 w-8 rounded-lg shrink-0 p-0 transition-colors ${isTranscribing ? 'text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
                >
                  {isTranscribing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                </Button>
              )}
              <Button onClick={() => sendMessage()} disabled={!input.trim() || loading || isRecording || isTranscribing} size="sm" className="h-8 w-8 rounded-lg shrink-0 p-0">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground text-center mt-1.5 hidden sm:block">
            <kbd className="px-1 py-0.5 rounded text-[9px] bg-muted font-mono">Enter</kbd> to send ·{' '}
            <kbd className="px-1 py-0.5 rounded text-[9px] bg-muted font-mono">Shift+Enter</kbd> for new line
          </p>
        </div>
      </div>
    </div>
  );
}
