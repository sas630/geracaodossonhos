import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, User, X, Save } from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { Persona } from '@/lib/types';

export default function PersonasPage() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [editTarget, setEditTarget] = useState<Persona | null | 'new'>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = async () => {
    if (!supabaseConfigured) {
      setPersonas([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase.from('personas').select('*').order('created_at', { ascending: false });
    if (data) setPersonas(data as Persona[]);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const openNew = () => {
    setForm({ name: '', description: '' });
    setError(null);
    setEditTarget('new');
  };

  const openEdit = (p: Persona) => {
    setForm({ name: p.name, description: p.description });
    setError(null);
    setEditTarget(p);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setError('O nome é obrigatório.'); return; }
    setSaving(true);
    setError(null);

    if (editTarget === 'new') {
      if (!supabaseConfigured) {
        setPersonas((prev) => [
          { id: `local-${Date.now()}`, user_id: '', name: form.name, description: form.description, created_at: new Date().toISOString() },
          ...prev,
        ]);
        setSaving(false);
        setEditTarget(null);
        return;
      }
      const { error: err } = await supabase.from('personas').insert({ name: form.name, description: form.description });
      if (err) { setError(err.message); setSaving(false); return; }
    } else if (editTarget) {
      if (!supabaseConfigured) {
        setPersonas((prev) => prev.map((pe) => (pe.id === (editTarget as Persona).id ? { ...pe, name: form.name, description: form.description } : pe)));
        setSaving(false);
        setEditTarget(null);
        return;
      }
      const { error: err } = await supabase.from('personas').update({ name: form.name, description: form.description }).eq('id', (editTarget as Persona).id);
      if (err) { setError(err.message); setSaving(false); return; }
    }

    setSaving(false);
    setEditTarget(null);
    fetch();
  };

  const handleDelete = async (id: string) => {
    if (supabaseConfigured) {
      await supabase.from('personas').delete().eq('id', id);
    }
    setPersonas((p) => p.filter((pe) => pe.id !== id));
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-4 md:px-8 py-5 md:py-6 border-b border-zinc-800/60 gap-3">
        <div className="min-w-0">
          <h1 className="text-lg md:text-xl font-semibold text-white">Personas</h1>
          <p className="text-zinc-500 text-sm mt-0.5 hidden sm:block">Crie personagens para se representar no roleplay</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 px-3 md:px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-xl transition-colors flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nova Persona</span>
          <span className="sm:hidden">Nova</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-zinc-700 border-t-purple-500 rounded-full animate-spin" />
          </div>
        ) : personas.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mb-4 border border-zinc-800">
              <User className="w-8 h-8 text-zinc-700" />
            </div>
            <p className="text-zinc-400 font-medium">Nenhuma persona criada</p>
            <p className="text-zinc-600 text-sm mt-1">Crie personas para usar no roleplay.</p>
            <button
              onClick={openNew}
              className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-xl transition-colors"
            >
              Criar persona
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {personas.map((persona) => (
              <div
                key={persona.id}
                className="group bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 hover:border-zinc-700 transition-all relative"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded-xl flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-zinc-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-semibold text-sm">{persona.name}</h3>
                    {persona.description && (
                      <p className="text-zinc-500 text-sm mt-1 leading-relaxed line-clamp-3">{persona.description}</p>
                    )}
                    <div className="text-zinc-600 text-xs mt-2">
                      {new Date(persona.created_at).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEdit(persona)}
                    className="p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-all"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(persona.id)}
                    className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editTarget !== null && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#121214] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
              <h2 className="text-white font-semibold">
                {editTarget === 'new' ? 'Nova Persona' : 'Editar Persona'}
              </h2>
              <button onClick={() => setEditTarget(null)} className="p-2 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">Nome *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Como você se chama nesta história?"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">Descrição</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Quem é você? Suas características, poderes, história..."
                  rows={4}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500 text-sm resize-none"
                />
              </div>

              {error && (
                <div className="bg-red-950/40 border border-red-800/50 rounded-xl px-4 py-3 text-red-400 text-sm">
                  {error}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-zinc-800">
              <button onClick={() => setEditTarget(null)} className="px-4 py-2.5 text-zinc-400 hover:text-zinc-200 text-sm transition-colors">
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors"
              >
                {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
