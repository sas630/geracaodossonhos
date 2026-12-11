import { useState, useEffect } from 'react';
import {
  X, Plus, Trash2, Save, Flame, BookOpen, ChevronDown, ChevronRight,
  Image, FileText, Settings2, User, MapPin, Package, Mic,
} from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { Scenario, Character } from '@/lib/types';

interface ScenarioEditorProps {
  scenario: Scenario | null;
  onClose: () => void;
  onSaved: (scenario: Scenario) => void;
}

const emptyScenario = {
  title: '',
  description: '',
  plot: { context: '', style: '', history: '' },
  characters: [] as Character[],
  openings: [] as string[],
  examples: [] as string[],
  nsfw: false,
};

function Accordion({ title, icon: Icon, children, defaultOpen = false }: {
  title: string; icon?: React.ElementType; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-zinc-800/80 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 bg-zinc-900/40 hover:bg-zinc-900/70 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5">
          {Icon && <Icon className="w-4 h-4 text-zinc-500" />}
          <span className="text-zinc-200 font-medium text-sm">{title}</span>
        </div>
        <ChevronDown className={`w-4 h-4 text-zinc-600 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-5 py-5 border-t border-zinc-800/60 bg-zinc-950/30">{children}</div>}
    </div>
  );
}

function CharacterBlock({ char, onRemove, onChange }: {
  char: Character;
  onRemove: () => void;
  onChange: (c: Character) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="border border-zinc-800 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/50">
        <button onClick={() => setExpanded((e) => !e)} className="flex items-center gap-2 flex-1 text-left">
          <ChevronRight className={`w-3.5 h-3.5 text-zinc-600 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          <span className="text-zinc-200 text-sm font-medium">{char.name || 'Novo personagem'}</span>
        </button>
        <button onClick={onRemove} className="p-1.5 text-zinc-700 hover:text-red-400 transition-colors">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      {expanded && (
        <div className="px-4 pb-4 pt-3 space-y-3 bg-zinc-950/20">
          <input
            value={char.name}
            onChange={(e) => onChange({ ...char, name: e.target.value })}
            placeholder="Nome do personagem"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm"
          />
          <textarea
            value={char.description}
            onChange={(e) => onChange({ ...char, description: e.target.value })}
            placeholder="Descrição — quem é, motivações, papel na história..."
            rows={3}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm resize-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={char.personality ?? ''}
              onChange={(e) => onChange({ ...char, personality: e.target.value })}
              placeholder="Personalidade"
              className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm"
            />
            <input
              value={char.appearance ?? ''}
              onChange={(e) => onChange({ ...char, appearance: e.target.value })}
              placeholder="Aparência"
              className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {[{ icon: User, label: '+ Persona' }, { icon: MapPin, label: '+ Localização' }, { icon: Package, label: '+ Objeto' }, { icon: Mic, label: '+ Narrador' }].map(({ icon: Icon, label }) => (
              <button key={label} className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/50 rounded-lg text-zinc-400 hover:text-zinc-200 text-xs transition-all">
                <Icon className="w-3 h-3" />
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ScenarioEditor({ scenario, onClose, onSaved }: ScenarioEditorProps) {
  const [form, setForm] = useState(emptyScenario);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newOpening, setNewOpening] = useState('');
  const [newExample, setNewExample] = useState('');
  const [activeDescTab, setActiveDescTab] = useState<'edit' | 'preview'>('edit');

  useEffect(() => {
    if (scenario) {
      setForm({
        title: scenario.title,
        description: scenario.description,
        plot: { context: scenario.plot?.context ?? '', style: scenario.plot?.style ?? '', history: scenario.plot?.history ?? '' },
        characters: scenario.characters ?? [],
        openings: scenario.openings ?? [],
        examples: scenario.examples ?? [],
        nsfw: scenario.nsfw,
      });
    } else {
      setForm(emptyScenario);
    }
  }, [scenario]);

  const updateChar = (idx: number, c: Character) => {
    const updated = [...form.characters];
    updated[idx] = c;
    setForm({ ...form, characters: updated });
  };

  const removeChar = (idx: number) => {
    setForm({ ...form, characters: form.characters.filter((_, i) => i !== idx) });
  };

  const addChar = () => {
    setForm({ ...form, characters: [...form.characters, { name: '', description: '', personality: '', appearance: '' }] });
  };

  const addOpening = () => {
    if (!newOpening.trim()) return;
    setForm({ ...form, openings: [...form.openings, newOpening] });
    setNewOpening('');
  };

  const addExample = () => {
    if (!newExample.trim()) return;
    setForm({ ...form, examples: [...form.examples, newExample] });
    setNewExample('');
  };

  const handleSave = async () => {
    if (!form.title.trim()) { setError('O título é obrigatório.'); return; }
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title,
      description: form.description,
      plot: form.plot,
      characters: form.characters,
      openings: form.openings,
      examples: form.examples,
      nsfw: form.nsfw,
    };

    let result;
    if (!supabaseConfigured) {
      result = {
        ...payload,
        id: scenario?.id ?? `local-${Date.now()}`,
        user_id: '',
        created_at: scenario?.created_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    } else if (scenario) {
      const { data, error: err } = await supabase.from('scenarios').update(payload).eq('id', scenario.id).select().maybeSingle();
      if (err) { setError(err.message); setSaving(false); return; }
      result = data;
    } else {
      const { data, error: err } = await supabase.from('scenarios').insert(payload).select().maybeSingle();
      if (err) { setError(err.message); setSaving(false); return; }
      result = data;
    }

    setSaving(false);
    if (result) {
      onSaved(result as Scenario);
    } else {
      setError('Falha ao salvar: a operação não retornou dados. Verifique se você está logado.');
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex bg-black/60 backdrop-blur-sm">
      <div className="flex-1 hidden md:block" onClick={onClose} />
      <div className="w-full max-w-2xl bg-[#0f0f11] border-l border-zinc-800 flex flex-col h-full overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-600/10 border border-purple-500/20 rounded-xl flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-purple-400" />
            </div>
            <h2 className="text-white font-semibold">{scenario ? 'Editar Cenário' : 'Novo Cenário'}</h2>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          {/* Basic info */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-zinc-500 mb-1.5 uppercase tracking-wider">Nome do cenário *</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex: O Reino Perdido de Eldoria"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/10 transition-all text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-500 mb-1.5 uppercase tracking-wider">Descrição do enredo</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Um resumo do que o jogador pode esperar..."
                rows={2}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 transition-all text-sm resize-none"
              />
            </div>
          </div>

          {/* Trama */}
          <Accordion title="Trama" icon={FileText} defaultOpen>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-600 mb-1.5">Contexto do mundo</label>
                <textarea
                  value={form.plot.context}
                  onChange={(e) => setForm({ ...form, plot: { ...form.plot, context: e.target.value } })}
                  placeholder="O mundo, a época, as regras da realidade..."
                  rows={4}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-600 mb-1.5">+ Estilo</label>
                  <input
                    value={form.plot.style}
                    onChange={(e) => setForm({ ...form, plot: { ...form.plot, style: e.target.value } })}
                    placeholder="Tom e estilo de escrita"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-600 mb-1.5">+ Histórico</label>
                  <input
                    value={form.plot.history}
                    onChange={(e) => setForm({ ...form, plot: { ...form.plot, history: e.target.value } })}
                    placeholder="Eventos passados relevantes"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm"
                  />
                </div>
              </div>
            </div>
          </Accordion>

          {/* Characters */}
          <Accordion title="Personagens" icon={User}>
            <div className="space-y-3">
              {form.characters.map((c, i) => (
                <CharacterBlock key={i} char={c} onChange={(nc) => updateChar(i, nc)} onRemove={() => removeChar(i)} />
              ))}
              <button
                onClick={addChar}
                className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-zinc-700/60 hover:border-purple-500/40 rounded-xl text-zinc-500 hover:text-purple-400 text-sm transition-all hover:bg-purple-500/5"
              >
                <Plus className="w-4 h-4" />
                Adicionar personagem
              </button>
            </div>
          </Accordion>

          {/* Openings */}
          <Accordion title="Aberturas (Openings)" icon={BookOpen}>
            <p className="text-zinc-600 text-xs mb-3">Crie uma abertura para apresentar a cena. A IA usará isso para iniciar a sessão.</p>
            <div className="space-y-2 mb-3">
              {form.openings.map((op, i) => (
                <div key={i} className="flex items-start gap-2 bg-zinc-900 border border-zinc-800 rounded-xl p-3">
                  <p className="flex-1 text-zinc-400 text-sm italic">"{op}"</p>
                  <button onClick={() => setForm({ ...form, openings: form.openings.filter((_, j) => j !== i) })} className="text-zinc-700 hover:text-red-400 transition-colors flex-shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <textarea
                value={newOpening}
                onChange={(e) => setNewOpening(e.target.value)}
                placeholder="Você acorda em uma floresta escura, sem lembrar como chegou aqui..."
                rows={2}
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm resize-none"
              />
              <button onClick={addOpening} disabled={!newOpening.trim()} className="px-4 self-end bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 rounded-xl py-2.5 transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </Accordion>

          {/* Examples */}
          <Accordion title="Exemplos" icon={FileText}>
            <p className="text-zinc-600 text-xs mb-3">Forneça exemplos de interação para guiar o estilo da IA.</p>
            <div className="space-y-2 mb-3">
              {form.examples.map((ex, i) => (
                <div key={i} className="flex items-start gap-2 bg-zinc-900 border border-zinc-800 rounded-xl p-3">
                  <p className="flex-1 text-zinc-400 text-sm">{ex}</p>
                  <button onClick={() => setForm({ ...form, examples: form.examples.filter((_, j) => j !== i) })} className="text-zinc-700 hover:text-red-400 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newExample}
                onChange={(e) => setNewExample(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExample(); } }}
                placeholder="Exemplo de interação..."
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm"
              />
              <button onClick={addExample} disabled={!newExample.trim()} className="px-4 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 rounded-xl py-2.5 transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </Accordion>

          {/* Description (Markdown) */}
          <Accordion title="Descrição (Markdown)" icon={FileText}>
            <div className="flex items-center gap-1 mb-3 p-0.5 bg-zinc-900 rounded-lg w-fit">
              {(['edit', 'preview'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveDescTab(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeDescTab === tab ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {tab === 'edit' ? 'Editar' : 'Pré-visualização'}
                </button>
              ))}
            </div>
            {activeDescTab === 'edit' ? (
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Descrição longa em Markdown..."
                rows={8}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/60 text-sm resize-none font-mono"
              />
            ) : (
              <div className="min-h-[120px] bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-300 text-sm whitespace-pre-wrap leading-relaxed">
                {form.description || <span className="text-zinc-700">Sem conteúdo</span>}
              </div>
            )}
          </Accordion>

          {/* Image upload */}
          <Accordion title="Imagens" icon={Image}>
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-800 hover:border-purple-500/30 rounded-2xl p-8 transition-colors cursor-pointer hover:bg-purple-500/5">
              <Image className="w-8 h-8 text-zinc-700 mb-2" />
              <p className="text-zinc-500 text-sm">Arraste uma imagem ou clique para selecionar</p>
              <p className="text-zinc-700 text-xs mt-1">PNG, JPG até 5MB</p>
            </div>
          </Accordion>

          {/* NSFW + Advanced */}
          <Accordion title="Avançado" icon={Settings2}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Flame className="w-4 h-4 text-amber-500" />
                <div>
                  <div className="text-sm text-white font-medium">Conteúdo adulto (18+)</div>
                  <div className="text-xs text-zinc-600">Habilita NSFW neste cenário</div>
                </div>
              </div>
              <button
                onClick={() => setForm({ ...form, nsfw: !form.nsfw })}
                className={`relative w-11 h-6 rounded-full transition-colors ${form.nsfw ? 'bg-amber-500' : 'bg-zinc-700'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${form.nsfw ? 'translate-x-5' : ''}`} />
              </button>
            </div>
          </Accordion>

          {error && <div className="bg-red-950/40 border border-red-800/50 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-5 pb-16 border-t border-zinc-800 bg-[#131316]">
          <button onClick={onClose} className="px-4 py-2.5 text-zinc-500 hover:text-zinc-200 text-sm transition-colors">Cancelar</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors"
          >
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
            {scenario ? 'Salvar' : 'Criar Cenário'}
          </button>
        </div>
      </div>
    </div>
  );
}
