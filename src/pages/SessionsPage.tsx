import { useEffect, useState } from 'react';
import { Plus, MessageSquare, Trash2, Flame, Clock, Play, BookOpen } from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { ChatSession, Scenario } from '@/lib/types';

interface SessionsPageProps {
  onOpenSession: (session: ChatSession) => void;
  onNewSession: () => void;
  refreshKey?: number;
}

export default function SessionsPage({ onOpenSession, onNewSession, refreshKey }: SessionsPageProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [scenarios, setScenarios] = useState<Record<string, Scenario>>({});
  const [loading, setLoading] = useState(true);

  const fetchSessions = async () => {
    if (!supabaseConfigured) {
      setSessions([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('chat_sessions')
      .select('*')
      .order('updated_at', { ascending: false });
    if (data) {
      setSessions(data as ChatSession[]);
      const ids = (data as ChatSession[]).filter((s) => s.scenario_id).map((s) => s.scenario_id as string);
      if (ids.length > 0) {
        const { data: scData } = await supabase.from('scenarios').select('id,title').in('id', ids);
        if (scData) {
          const map: Record<string, Scenario> = {};
          for (const sc of scData) map[sc.id] = sc as Scenario;
          setScenarios(map);
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => { fetchSessions(); }, [refreshKey]);

  const handleDelete = async (id: string) => {
    if (supabaseConfigured) {
      await supabase.from('chat_sessions').delete().eq('id', id);
    }
    setSessions((s) => s.filter((se) => se.id !== id));
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-4 md:px-8 py-5 md:py-6 border-b border-zinc-800/60 gap-3">
        <div className="min-w-0">
          <h1 className="text-lg md:text-xl font-semibold text-white truncate">Sessões</h1>
          <p className="text-zinc-500 text-sm mt-0.5 hidden sm:block">Seus chats ativos e histórico</p>
        </div>
        <button
          onClick={onNewSession}
          className="flex items-center gap-2 px-3 md:px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-xl transition-colors flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nova Sessão</span>
          <span className="sm:hidden">Nova</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-zinc-700 border-t-purple-500 rounded-full animate-spin" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mb-4 border border-zinc-800">
              <MessageSquare className="w-8 h-8 text-zinc-700" />
            </div>
            <p className="text-zinc-400 font-medium">Nenhuma sessão ainda</p>
            <p className="text-zinc-600 text-sm mt-1">Inicie um roleplay a partir de um cenário.</p>
            <button
              onClick={onNewSession}
              className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-xl transition-colors"
            >
              Nova sessão
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="group flex items-center gap-4 bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 rounded-2xl px-5 py-4 transition-all cursor-pointer"
                onClick={() => onOpenSession(session)}
              >
                <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MessageSquare className="w-5 h-5 text-zinc-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-white font-medium text-sm">{session.title}</h3>
                    {session.nsfw && (
                      <span className="flex items-center gap-1 text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-full px-1.5 py-0.5">
                        <Flame className="w-2.5 h-2.5" />
                        18+
                      </span>
                    )}
                  </div>
                  {session.scenario_id && scenarios[session.scenario_id] && (
                    <div className="flex items-center gap-1 text-zinc-600 text-xs mt-0.5">
                      <BookOpen className="w-3 h-3" />
                      {scenarios[session.scenario_id].title}
                    </div>
                  )}
                  <div className="flex items-center gap-1 text-zinc-700 text-xs mt-1">
                    <Clock className="w-3 h-3" />
                    {new Date(session.updated_at).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <button
                    onClick={(e) => { e.stopPropagation(); onOpenSession(session); }}
                    className="p-2 bg-purple-600/15 hover:bg-purple-600/30 text-purple-400 rounded-xl transition-colors"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(session.id); }}
                    className="p-2 text-zinc-600 hover:text-red-400 hover:bg-zinc-800 rounded-xl transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
