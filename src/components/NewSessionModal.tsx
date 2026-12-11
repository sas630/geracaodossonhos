import { useState } from 'react';
import { X, BookOpen, Sparkles, Flame, User, Image } from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { Scenario, ChatSession, Persona } from '@/lib/types';

interface NewSessionModalProps {
  scenarios: Scenario[];
  personas: Persona[];
  onClose: () => void;
  onCreated: (session: ChatSession) => void;
}

export default function NewSessionModal({ scenarios, personas, onClose, onCreated }: NewSessionModalProps) {
  const [tab, setTab] = useState<'roleplay' | 'persona'>('roleplay');
  const [title, setTitle] = useState('');
  const [selectedScenario, setSelectedScenario] = useState<string | null>(null);
  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
  const [nsfw, setNsfw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    const finalTitle =
      title.trim() ||
      (selectedScenario ? scenarios.find((s) => s.id === selectedScenario)?.title ?? 'Nova Sessão' : 'Nova Sessão');
    setSaving(true);
    setError(null);

    if (!supabaseConfigured) {
      onCreated({
        id: `local-${Date.now()}`,
        user_id: '',
        title: finalTitle,
        scenario_id: selectedScenario,
        persona_id: selectedPersona,
        nsfw,
        current_context: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      setSaving(false);
      return;
    }

    const { data, error: err } = await supabase
      .from('chat_sessions')
      .insert({ title: finalTitle, scenario_id: selectedScenario, persona_id: selectedPersona, nsfw })
      .select()
      .maybeSingle();

    if (err) { setError(err.message); setSaving(false); return; }
    if (data) onCreated(data as ChatSession);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-[#111113] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-600/10 border border-purple-500/20 rounded-xl flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-purple-400" />
            </div>
            <h2 className="text-white font-semibold">Nova Sessão de Roleplay</h2>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-6 pt-4">
          {[{ id: 'roleplay', label: 'Interpretação de Papéis' }, { id: 'persona', label: 'Definir Sua Persona' }].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id as typeof tab)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${tab === id ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="px-6 py-5 space-y-4">
          {tab === 'roleplay' ? (
            <>
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 uppercase tracking-wider">Título da sessão</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Deixe em branco para usar o nome do cenário"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-2 uppercase tracking-wider">Cenário (opcional)</label>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  <button
                    onClick={() => setSelectedScenario(null)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm border transition-all text-left ${!selectedScenario ? 'bg-zinc-800 border-zinc-700 text-white' : 'border-zinc-800/60 text-zinc-400 hover:bg-zinc-900'}`}
                  >
                    <Sparkles className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                    Sem cenário (roleplay livre)
                  </button>
                  {scenarios.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedScenario(s.id)}
                      className={`w-full flex items-start gap-3 px-4 py-3 rounded-xl text-sm border transition-all text-left ${selectedScenario === s.id ? 'bg-zinc-800 border-zinc-700 text-white' : 'border-zinc-800/60 text-zinc-400 hover:bg-zinc-900'}`}
                    >
                      <BookOpen className="w-4 h-4 text-zinc-600 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-zinc-200 text-sm">{s.title}</div>
                        {s.description && <div className="text-zinc-600 text-xs mt-0.5 line-clamp-1">{s.description}</div>}
                      </div>
                      {s.nsfw && <Flame className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <div>
                    <div className="text-white text-sm font-medium">Conteúdo adulto (18+)</div>
                    <div className="text-zinc-600 text-xs">Permite NSFW nesta sessão</div>
                  </div>
                </div>
                <button
                  onClick={() => setNsfw(!nsfw)}
                  className={`relative w-10 h-6 rounded-full transition-colors flex-shrink-0 ${nsfw ? 'bg-amber-500' : 'bg-zinc-700'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${nsfw ? 'translate-x-4' : ''}`} />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Persona setup tab */}
              <div className="flex flex-col items-center mb-4">
                <div className="w-20 h-20 bg-zinc-800 border-2 border-dashed border-zinc-700 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-purple-500/50 hover:bg-zinc-800/80 transition-all">
                  <Image className="w-6 h-6 text-zinc-600 mb-1" />
                  <span className="text-zinc-700 text-xs">Avatar</span>
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 uppercase tracking-wider">Escolher persona</label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  <button
                    onClick={() => setSelectedPersona(null)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm border transition-all text-left ${!selectedPersona ? 'bg-zinc-800 border-zinc-700 text-white' : 'border-zinc-800/60 text-zinc-400 hover:bg-zinc-900'}`}
                  >
                    <User className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                    Você (sem persona)
                  </button>
                  {personas.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPersona(p.id)}
                      className={`w-full flex items-start gap-3 px-4 py-2.5 rounded-xl text-sm border transition-all text-left ${selectedPersona === p.id ? 'bg-zinc-800 border-zinc-700 text-white' : 'border-zinc-800/60 text-zinc-400 hover:bg-zinc-900'}`}
                    >
                      <User className="w-4 h-4 text-zinc-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="font-medium text-zinc-200">{p.name}</div>
                        {p.description && <div className="text-zinc-600 text-xs mt-0.5 line-clamp-1">{p.description}</div>}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {error && <div className="bg-red-950/40 border border-red-800/50 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-zinc-800">
          <button onClick={onClose} className="px-4 py-2.5 text-zinc-500 hover:text-zinc-200 text-sm transition-colors">Cancelar</button>
          <button
            onClick={handleCreate}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Iniciar Jogo
          </button>
        </div>
      </div>
    </div>
  );
}
