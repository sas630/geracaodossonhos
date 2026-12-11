import { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft, Bot, UserCircle2, Scroll, SlidersHorizontal, BookOpen, User,
  ChevronDown, Trash2, RefreshCw, Flame, Plus, MapPin, Package, Mic,
  MessageSquare, BookMarked, Wand2, GitBranch,
} from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { ChatSession, ChatMessage, Scenario, Persona } from '@/lib/types';
import ChatInputBar, { type InputMode } from '@/components/ChatInputBar';
import { compilePrompt, getAIConfig, streamAIResponse } from '@/lib/ai';

interface ChatPageProps {
  session: ChatSession;
  onBack: () => void;
  onBranch: (fromMessageId: string) => void;
}

type RightTab = 'scenario' | 'settings' | 'assistant';
type ContinueAs = 'Você' | 'NPC' | 'Personalizado';

function AccordionPanel({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-zinc-800/50 last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between py-3 text-left"
      >
        <span className="text-zinc-300 text-xs font-semibold uppercase tracking-wider">{title}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-zinc-600 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="pb-4">{children}</div>}
    </div>
  );
}

function MessageBubble({ msg, onBranch }: { msg: ChatMessage; onBranch?: () => void }) {
  if (msg.type === 'instruction' || msg.type === 'system') {
    return (
      <div className="flex justify-center my-2">
        <div className="flex items-center gap-2 px-4 py-1.5 bg-amber-950/20 border border-amber-800/20 rounded-full text-amber-600/80 text-xs max-w-lg">
          <SlidersHorizontal className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">{msg.content}</span>
        </div>
      </div>
    );
  }

  if (msg.type === 'narrative') {
    return (
      <div className="flex justify-center my-4">
        <p className="text-zinc-500 text-sm italic text-center max-w-lg px-6">— {msg.content} —</p>
      </div>
    );
  }

  const isAssistant = msg.role === 'assistant';
  return (
    <div className={`flex gap-3 py-2 group ${isAssistant ? '' : 'flex-row-reverse'}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
        isAssistant ? 'bg-purple-950/60 border border-purple-800/40' : 'bg-zinc-800 border border-zinc-700'
      }`}>
        {isAssistant ? <Bot className="w-4 h-4 text-purple-300" /> : <UserCircle2 className="w-4 h-4 text-zinc-400" />}
      </div>
      <div className={`relative max-w-[72%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
        isAssistant
          ? 'bg-[#1c1c22] border border-zinc-800/60 text-zinc-100'
          : 'bg-zinc-800 border border-zinc-700/40 text-zinc-100'
      }`}>
        {msg.content}
        {onBranch && (
          <button
            onClick={onBranch}
            title="Criar novo chat a partir desta mensagem"
            className="absolute -bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-2 py-1 bg-zinc-900 border border-zinc-700 hover:border-purple-500 hover:text-purple-300 rounded-lg text-[10px] text-zinc-500 shadow-lg"
          >
            <GitBranch className="w-3 h-3" />
            Ramificar
          </button>
        )}
      </div>
    </div>
  );
}

export default function ChatPage({ session: initialSession, onBack, onBranch }: ChatPageProps) {
  const [session, setSession] = useState<ChatSession>(initialSession);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [rightTab, setRightTab] = useState<RightTab>('scenario');
  const [rightOpen, setRightOpen] = useState(typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
  const [nsfw, setNsfw] = useState(session.nsfw);
  const [continueAs, setContinueAs] = useState<ContinueAs>('Você');
  const [showContinueMenu, setShowContinueMenu] = useState(false);
  const [notes, setNotes] = useState<string>((session.current_context as Record<string, unknown>)?.notes as string ?? '');
  const [notesSaving, setNotesSaving] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const notesTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notesRef = useRef('');
  notesRef.current = notes;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamText]);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const load = async () => {
      const [msgRes, personasRes] = await Promise.all([
        supabase.from('messages').select('*').eq('session_id', session.id).order('created_at'),
        supabase.from('personas').select('*').order('created_at', { ascending: false }),
      ]);
      if (msgRes.data) setMessages(msgRes.data as ChatMessage[]);
      if (personasRes.data) setPersonas(personasRes.data as Persona[]);

      if (session.scenario_id) {
        const { data: sc } = await supabase.from('scenarios').select('*').eq('id', session.scenario_id).maybeSingle();
        if (sc) setScenario(sc as Scenario);
      }
      if (session.persona_id) {
        const { data: pe } = await supabase.from('personas').select('*').eq('id', session.persona_id).maybeSingle();
        if (pe) setPersona(pe as Persona);
      }
    };
    load();
  }, [session]);

  // Auto-save notes with debounce
  useEffect(() => {
    if (!supabaseConfigured) return;
    if (notesTimer.current) clearTimeout(notesTimer.current);
    if (notes === ((session.current_context as Record<string, unknown>)?.notes as string ?? '')) return;
    setNotesSaving(true);
    notesTimer.current = setTimeout(async () => {
      const newContext = { ...(session.current_context as Record<string, unknown> ?? {}), notes: notesRef.current };
      await supabase.from('chat_sessions').update({ current_context: newContext }).eq('id', session.id);
      setNotesSaving(false);
    }, 1200);
    return () => { if (notesTimer.current) clearTimeout(notesTimer.current); };
  }, [notes, session]);

  const handleSend = useCallback(async (text: string, mode: InputMode) => {
    if (loading) return;

    const msgType = mode === 'instruction' ? 'instruction' : mode === 'narrative' ? 'narrative' : 'message';
    let userMsgData: ChatMessage | null = null;
    if (supabaseConfigured) {
      const { data } = await supabase.from('messages').insert({
        session_id: session.id,
        role: 'user',
        content: text,
        type: msgType,
      }).select().maybeSingle();
      userMsgData = data as ChatMessage | null;
    }

    const localUserMsg: ChatMessage = userMsgData ?? {
      id: `local-${Date.now()}`,
      session_id: session.id,
      role: 'user',
      content: text,
      type: msgType,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, localUserMsg]);
    setLoading(true);
    setStreamText('');

    const config = getAIConfig();
    const effectiveNsfw = nsfw || config.globalNsfw;
    const allMessages = [...messages, localUserMsg];
    const prompt = compilePrompt(scenario, persona, allMessages, effectiveNsfw);

    abortRef.current = new AbortController();
    let fullText = '';
    try {
      fullText = await streamAIResponse(config, prompt, (chunk) => setStreamText((s) => s + chunk), abortRef.current.signal);
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        fullText = `⚠️ ${(err as Error).message ?? 'Erro ao conectar com a IA'}`;
        setStreamText(fullText);
      }
    }

    setStreamText('');
    setLoading(false);

    if (fullText) {
      let aiMsg: ChatMessage | null = null;
      if (supabaseConfigured) {
        const { data } = await supabase.from('messages').insert({
          session_id: session.id,
          role: 'assistant',
          content: fullText,
          type: 'message',
        }).select().maybeSingle();
        aiMsg = data as ChatMessage | null;
      }
      const localAiMsg: ChatMessage = aiMsg ?? {
        id: `local-ai-${Date.now()}`,
        session_id: session.id,
        role: 'assistant',
        content: fullText,
        type: 'message',
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, localAiMsg]);

      // Auto-update session title from first user message
      if (supabaseConfigured) {
        const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (messages.length === 0 && text.length > 0) {
          const title = text.length > 40 ? text.slice(0, 40) + '...' : text;
          updatePayload.title = title;
          setSession((s) => ({ ...s, title }));
        }
        await supabase.from('chat_sessions').update(updatePayload).eq('id', session.id);
      }
    }
  }, [loading, messages, session, scenario, persona, nsfw]);

  const setPersonaForSession = async (p: Persona | null) => {
    setPersona(p);
    if (supabaseConfigured) {
      await supabase.from('chat_sessions').update({ persona_id: p?.id ?? null }).eq('id', session.id);
    }
    setSession({ ...session, persona_id: p?.id ?? null });
  };

  const clearMessages = async () => {
    if (supabaseConfigured) {
      await supabase.from('messages').delete().eq('session_id', session.id);
    }
    setMessages([]);
  };

  const tabs: { id: RightTab; label: string }[] = [
    { id: 'scenario', label: 'Cenário' },
    { id: 'settings', label: 'Config' },
    { id: 'assistant', label: 'Assistente' },
  ];

  return (
    <div className="flex-1 flex h-full overflow-hidden">
      {/* ── MAIN CHAT AREA ─────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Breadcrumb + toolbar */}
        <div className="flex items-center justify-between gap-2 px-3 md:px-5 py-3 border-b border-zinc-800/50 bg-[#0d0d0f]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={onBack}
              className="p-1.5 text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-all flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <nav className="hidden sm:flex items-center gap-1 text-xs text-zinc-600 min-w-0">
              <span className="hover:text-zinc-400 cursor-pointer transition-colors">Menu</span>
              <span className="text-zinc-800">/</span>
              {scenario && <span className="truncate max-w-[120px] hover:text-zinc-400 cursor-pointer transition-colors">{scenario.title}</span>}
              {scenario && <span className="text-zinc-800">/</span>}
              <span className="text-zinc-400 truncate max-w-[100px]">{session.title}</span>
            </nav>
            <span className="sm:hidden text-zinc-400 text-sm font-medium truncate">{session.title}</span>
          </div>

          {/* Center controls */}
          <div className="hidden md:flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowContinueMenu((o) => !o)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs text-zinc-300 transition-all"
              >
                Continuar como:
                <span className="text-purple-300 font-medium">{continueAs}</span>
                <ChevronDown className="w-3 h-3 text-zinc-600" />
              </button>
              {showContinueMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowContinueMenu(false)} />
                  <div className="absolute top-full mt-1 left-0 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl z-50 overflow-hidden py-1">
                    {(['Você', 'NPC', 'Personalizado'] as ContinueAs[]).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => { setContinueAs(opt); setShowContinueMenu(false); }}
                        className={`w-full px-4 py-2 text-xs text-left transition-colors ${continueAs === opt ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 transition-all flex items-center gap-1.5">
              <Wand2 className="w-3 h-3" />
              Sugerir próximos passos
            </button>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 md:gap-2 flex-shrink-0">
            {nsfw && (
              <span className="flex items-center gap-1 text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-full px-2 py-0.5">
                <Flame className="w-3 h-3" />
                18+
              </span>
            )}
            <button
              onClick={clearMessages}
              className="p-1.5 text-zinc-600 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-all"
              title="Limpar conversa"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setRightOpen((o) => !o)}
              className={`p-1.5 rounded-lg transition-all ${rightOpen ? 'bg-zinc-800 text-white' : 'text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800'}`}
              title="Painel do cenário"
            >
              <BookMarked className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-6 md:px-8 py-4">
          {messages.length === 0 && !streamText && !loading ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-14 h-14 bg-purple-950/30 border border-purple-800/20 rounded-2xl flex items-center justify-center mb-4">
                <Scroll className="w-7 h-7 text-purple-400/40" />
              </div>
              <p className="text-zinc-400 font-medium">A história começa aqui</p>
              <p className="text-zinc-600 text-sm mt-1 max-w-xs">
                {scenario?.openings?.length ? 'Escolha uma abertura ou escreva sua primeira mensagem.' : 'Escreva para começar a aventura.'}
              </p>
              {scenario?.openings && scenario.openings.length > 0 && (
                <div className="mt-6 space-y-2 max-w-md w-full">
                  {scenario.openings.slice(0, 3).map((op, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(op, 'message')}
                      className="w-full text-left px-5 py-3.5 bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-2xl text-zinc-400 hover:text-zinc-200 text-sm transition-all italic"
                    >
                      "{op}"
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-2xl mx-auto">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  onBranch={() => onBranch(msg.id)}
                />
              ))}

              {streamText && (
                <div className="flex gap-3 py-2">
                  <div className="w-8 h-8 rounded-full bg-purple-950/60 border border-purple-800/40 flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-purple-300" />
                  </div>
                  <div className="max-w-[72%] px-4 py-3 rounded-2xl bg-[#1c1c22] border border-zinc-800/60 text-zinc-100 text-sm leading-relaxed">
                    {streamText}
                    <span className="inline-block w-0.5 h-4 bg-purple-400 animate-pulse ml-0.5 align-text-bottom" />
                  </div>
                </div>
              )}
              {loading && !streamText && (
                <div className="flex gap-3 py-2">
                  <div className="w-8 h-8 rounded-full bg-purple-950/60 border border-purple-800/40 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-purple-300" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl bg-[#1c1c22] border border-zinc-800/60 flex items-center gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="px-3 sm:px-6 pb-4 md:pb-5 pt-2">
          <ChatInputBar onSend={handleSend} disabled={loading} loading={loading} />
        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────────────── */}
      {rightOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setRightOpen(false)} />
          <div className="fixed md:relative right-0 top-0 h-full w-[280px] md:w-72 flex-shrink-0 border-l border-zinc-800/50 flex flex-col bg-[#0a0a0c] overflow-hidden z-50 md:z-auto">
          {/* Tabs */}
          <div className="flex items-center gap-0.5 border-b border-zinc-800/50 px-2 py-2">
            {tabs.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setRightTab(id)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  rightTab === id ? 'bg-zinc-800 text-white' : 'text-zinc-600 hover:text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-0">
            {rightTab === 'scenario' && (
              <>
                <AccordionPanel title="Notas Privadas">
                  <div className="relative">
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Anotações pessoais sobre a sessão..."
                      rows={3}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-zinc-300 placeholder-zinc-700 focus:outline-none focus:border-zinc-600 text-xs resize-none"
                    />
                    {notesSaving && (
                      <span className="absolute bottom-2 right-2 text-[10px] text-zinc-600">salvando...</span>
                    )}
                  </div>
                </AccordionPanel>

                <AccordionPanel title="Trama" defaultOpen>
                  <div className="space-y-3">
                    <textarea
                      value={scenario?.plot?.context ?? ''}
                      readOnly
                      placeholder="Descrição da trama"
                      rows={3}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-3 py-2.5 text-zinc-400 placeholder-zinc-700 text-xs resize-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[{ icon: BookOpen, label: '+ Contexto' }, { icon: Wand2, label: '+ Estilo' }, { icon: RefreshCw, label: '+ Histórico' }].map(({ icon: Icon, label }) => (
                        <button key={label} className="flex items-center gap-1 px-2.5 py-1.5 bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/40 rounded-lg text-zinc-500 hover:text-zinc-300 text-xs transition-all">
                          <Icon className="w-3 h-3" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </AccordionPanel>

                <AccordionPanel title="Suas Personas" defaultOpen>
                  <div className="space-y-1.5">
                    <button
                      onClick={() => setPersonaForSession(null)}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs border transition-all ${!persona ? 'bg-zinc-800 border-zinc-700 text-white' : 'border-zinc-800/60 text-zinc-500 hover:bg-zinc-900'}`}
                    >
                      <User className="w-3.5 h-3.5" />
                      Nenhuma (padrão)
                    </button>
                    {personas.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setPersonaForSession(p)}
                        className={`w-full flex flex-col items-start px-3 py-2 rounded-xl text-xs border transition-all ${persona?.id === p.id ? 'bg-zinc-800 border-zinc-700 text-white' : 'border-zinc-800/60 text-zinc-400 hover:bg-zinc-900'}`}
                      >
                        <span className="font-medium">{p.name}</span>
                        {p.description && <span className="text-zinc-600 mt-0.5 line-clamp-1">{p.description}</span>}
                      </button>
                    ))}
                  </div>
                </AccordionPanel>

                <AccordionPanel title="Personagens" defaultOpen>
                  <div className="space-y-2">
                    {scenario?.characters && scenario.characters.length > 0 ? scenario.characters.map((c, i) => (
                      <div key={i} className="bg-zinc-900/60 border border-zinc-800/60 rounded-xl p-3">
                        <div className="text-zinc-200 text-xs font-medium">{c.name}</div>
                        {c.description && <p className="text-zinc-600 text-xs mt-1 line-clamp-2">{c.description}</p>}
                      </div>
                    )) : (
                      <p className="text-zinc-700 text-xs">Sem personagens neste cenário.</p>
                    )}
                  </div>
                </AccordionPanel>

                <div className="pt-2 pb-1">
                  <div className="flex flex-wrap gap-1.5">
                    {[{ icon: MapPin, label: '+ Localização' }, { icon: Package, label: '+ Objeto' }, { icon: Mic, label: '+ Narrador' }].map(({ icon: Icon, label }) => (
                      <button key={label} className="flex items-center gap-1 px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-600 hover:text-zinc-300 text-xs transition-all">
                        <Icon className="w-3 h-3" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {rightTab === 'settings' && (
              <div className="space-y-5 pt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-medium text-zinc-200">Conteúdo 18+</div>
                    <div className="text-xs text-zinc-600 mt-0.5">Habilita NSFW nesta sessão</div>
                  </div>
                  <button
                    onClick={async () => {
                      const v = !nsfw;
                      setNsfw(v);
                      if (supabaseConfigured) {
                        await supabase.from('chat_sessions').update({ nsfw: v }).eq('id', session.id);
                      }
                    }}
                    className={`relative w-10 h-5.5 rounded-full transition-colors flex-shrink-0 ${nsfw ? 'bg-amber-500' : 'bg-zinc-700'}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 bg-white rounded-full transition-transform ${nsfw ? 'translate-x-5' : ''}`} />
                  </button>
                </div>

                <button
                  onClick={clearMessages}
                  className="w-full flex items-center gap-2 px-3 py-2.5 bg-red-950/20 hover:bg-red-950/40 border border-red-900/30 rounded-xl text-red-400 text-xs transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reiniciar conversa
                </button>
              </div>
            )}

            {rightTab === 'assistant' && (
              <div className="space-y-4 pt-2">
                <p className="text-zinc-600 text-xs">Sugestões de próximos passos para a história:</p>
                <div className="space-y-2">
                  {[
                    'Introduzir um personagem misterioso',
                    'Revelar uma informação surpreendente',
                    'Criar uma cena de ação ou conflito',
                    'Desenvolver o relacionamento entre os personagens',
                  ].map((sug) => (
                    <button
                      key={sug}
                      onClick={() => handleSend(sug, 'instruction')}
                      className="w-full text-left px-3 py-2.5 bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-xl text-zinc-400 hover:text-zinc-200 text-xs transition-all flex items-start gap-2"
                    >
                      <Plus className="w-3 h-3 text-purple-400 mt-0.5 flex-shrink-0" />
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        </>
      )}
    </div>
  );
}
