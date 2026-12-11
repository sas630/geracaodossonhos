import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  BookOpen,
  MoreHorizontal,
  Pencil,
  Trash2,
  MessageSquare,
  Flame,
  Clock,
} from 'lucide-react';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { Scenario } from '@/lib/types';

interface LibraryPageProps {
  onEditScenario: (scenario: Scenario | null) => void;
  onStartChat: (scenario: Scenario) => void;
}

export default function LibraryPage({ onEditScenario, onStartChat }: LibraryPageProps) {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchScenarios = async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('scenarios')
      .select('*')
      .order('updated_at', { ascending: false });
    if (!error && data) setScenarios(data as Scenario[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchScenarios();
  }, []);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    if (supabaseConfigured) {
      await supabase.from('scenarios').delete().eq('id', id);
    }
    setScenarios((s) => s.filter((sc) => sc.id !== id));
    setOpenMenu(null);
    setDeleting(null);
  };

  const filtered = scenarios.filter(
    (s) =>
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 md:px-8 py-5 md:py-6 border-b border-zinc-800/60 gap-3">
        <div className="min-w-0">
          <h1 className="text-lg md:text-xl font-semibold text-white">Biblioteca</h1>
          <p className="text-zinc-500 text-sm mt-0.5">
            {scenarios.length} cenário{scenarios.length !== 1 ? 's' : ''} criado{scenarios.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => onEditScenario(null)}
          className="flex items-center gap-2 px-3 md:px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-xl transition-colors flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Novo Cenário</span>
          <span className="sm:hidden">Novo</span>
        </button>
      </div>

      {/* Search */}
      <div className="px-4 md:px-8 py-4 border-b border-zinc-800/40">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cenários..."
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-zinc-700 border-t-purple-500 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mb-4 border border-zinc-800">
              <BookOpen className="w-8 h-8 text-zinc-700" />
            </div>
            <p className="text-zinc-400 font-medium">
              {search ? 'Nenhum cenário encontrado' : 'Nenhum cenário ainda'}
            </p>
            <p className="text-zinc-600 text-sm mt-1">
              {search ? 'Tente uma busca diferente.' : 'Crie seu primeiro cenário de roleplay.'}
            </p>
            {!search && (
              <button
                onClick={() => onEditScenario(null)}
                className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-xl transition-colors"
              >
                Criar cenário
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((scenario) => (
              <div
                key={scenario.id}
                className="group bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 hover:border-zinc-700 hover:bg-zinc-900/90 transition-all relative"
              >
                {/* NSFW badge */}
                {scenario.nsfw && (
                  <span className="absolute top-3.5 right-10 flex items-center gap-1 text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-full px-2 py-0.5">
                    <Flame className="w-2.5 h-2.5" />
                    18+
                  </span>
                )}

                {/* Menu */}
                <div className="absolute top-3 right-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenu(openMenu === scenario.id ? null : scenario.id);
                    }}
                    className="p-1.5 text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-all md:opacity-0 md:group-hover:opacity-100 opacity-100"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {openMenu === scenario.id && (
                    <div className="absolute right-0 top-8 w-40 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl z-10 overflow-hidden py-1">
                      <button
                        onClick={() => { setOpenMenu(null); onEditScenario(scenario); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(scenario.id)}
                        disabled={deleting === scenario.id}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Excluir
                      </button>
                    </div>
                  )}
                </div>

                {/* Card content */}
                <div className="pr-6">
                  <h3 className="text-white font-semibold text-base leading-snug line-clamp-2">
                    {scenario.title}
                  </h3>
                  {scenario.description && (
                    <p className="text-zinc-500 text-sm mt-2 line-clamp-3 leading-relaxed">
                      {scenario.description}
                    </p>
                  )}
                </div>

                {/* Characters preview */}
                {scenario.characters && scenario.characters.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {scenario.characters.slice(0, 4).map((c, i) => (
                      <span
                        key={i}
                        className="text-xs text-zinc-400 bg-zinc-800 border border-zinc-700/50 rounded-full px-2.5 py-0.5"
                      >
                        {c.name}
                      </span>
                    ))}
                    {scenario.characters.length > 4 && (
                      <span className="text-xs text-zinc-600 bg-zinc-800/50 rounded-full px-2.5 py-0.5">
                        +{scenario.characters.length - 4}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-zinc-800/60 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-zinc-600 text-xs">
                    <Clock className="w-3 h-3" />
                    {new Date(scenario.updated_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                  </div>
                  <button
                    onClick={() => onStartChat(scenario)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/15 hover:bg-purple-600/30 text-purple-300 text-xs font-medium rounded-lg transition-colors border border-purple-500/20"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Jogar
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
