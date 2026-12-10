import { useState } from 'react';
import {
  Moon, Compass, MessageSquare, BookOpen, Globe, Folder, ImagePlus,
  Blocks, Wand2, Upload, Home, HelpCircle, ChevronDown, Settings,
  LogOut, User, ChevronRight, Plus, X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

export type NavPage =
  | 'home'
  | 'sessions'
  | 'stories'
  | 'library'
  | 'collections'
  | 'public'
  | 'personas'
  | 'settings';

interface SidebarProps {
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
  onNewScenario: () => void;
  onNewSession: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.ElementType;
}

const sections: { title: string; items: NavItem[] }[] = [
  {
    title: 'Jogos e Histórias',
    items: [
      { id: 'public', label: 'Cenários Públicos', icon: Compass },
      { id: 'sessions', label: 'Suas dramatizações', icon: MessageSquare },
      { id: 'stories', label: 'Suas histórias', icon: BookOpen },
      { id: 'library', label: 'Seus cenários', icon: Globe },
      { id: 'collections', label: 'Suas coleções', icon: Folder },
    ],
  },
];

const docLinks = [
  { label: 'Lar', icon: Home },
  { label: 'Como fazer RPG', icon: HelpCircle },
  { label: 'Como Escrever Histórias', icon: BookOpen },
  { label: 'Como criar um cenário', icon: Wand2 },
];

export default function Sidebar({
  currentPage, onNavigate, onNewScenario, onNewSession, collapsed = false, onToggleCollapse,
}: SidebarProps) {
  const { user, signOut } = useAuth();
  const [expandedSection, setExpandedSection] = useState<string | null>('Jogos e Histórias');
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  const displayEmail = user?.email
    ? user.email.length > 18
      ? user.email.slice(0, 15) + '...'
      : user.email
    : '';

  const handleNavigate = (page: NavPage) => {
    onNavigate(page);
    if (isMobile && onToggleCollapse) onToggleCollapse();
  };

  const handleNewSession = () => {
    onNewSession();
    if (isMobile && onToggleCollapse) onToggleCollapse();
  };

  const handleNewScenario = () => {
    onNewScenario();
    if (isMobile && onToggleCollapse) onToggleCollapse();
  };

  const sidebarContent = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5 px-4 py-4 border-b border-zinc-800/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <Moon className="w-6 h-6 text-purple-400 flex-shrink-0" strokeWidth={1.5} />
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-white font-bold text-sm leading-tight truncate">Geração dos Sonhos</div>
              <div className="text-zinc-600 text-[10px] leading-tight">Liberte a sua imaginação.</div>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            onClick={onToggleCollapse}
            className="p-1.5 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-all flex-shrink-0 md:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Quick actions */}
      {!collapsed && (
        <div className="px-3 py-3 space-y-1.5 border-b border-zinc-800/50">
          <button
            onClick={handleNewSession}
            className="w-full flex items-center gap-2 px-3 py-2 bg-purple-600/15 hover:bg-purple-600/25 border border-purple-500/20 rounded-xl text-purple-300 text-xs font-medium transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Roleplay
          </button>
          <button
            onClick={handleNewScenario}
            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-zinc-900 rounded-xl text-zinc-500 hover:text-zinc-200 text-xs transition-all"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Criar Cenário
          </button>
        </div>
      )}

      {/* Nav sections */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {sections.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <button
                onClick={() => setExpandedSection(expandedSection === section.title ? null : section.title)}
                className="w-full flex items-center justify-between px-2 py-1.5 text-zinc-600 hover:text-zinc-400 text-[10px] font-semibold uppercase tracking-widest transition-colors"
              >
                <span>{section.title}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${expandedSection === section.title ? 'rotate-180' : ''}`} />
              </button>
            )}
            {(collapsed || expandedSection === section.title) && section.items.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleNavigate(id)}
                title={collapsed ? label : undefined}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all ${
                  currentPage === id
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900/70'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span>{label}</span>}
              </button>
            ))}
          </div>
        ))}

        {/* Misc section */}
        {!collapsed && (
          <div className="pt-1">
            <div className="px-2 py-1.5 text-zinc-600 text-[10px] font-semibold uppercase tracking-widest">Diversos</div>
            {[
              { icon: ImagePlus, label: 'Gerar Imagens' },
              { icon: Blocks, label: 'Blocos de construção' },
              { icon: Upload, label: 'Importar' },
            ].map(({ icon: Icon, label }) => (
              <button
                key={label}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900/70 transition-all"
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Documentation */}
        {!collapsed && (
          <div className="pt-1">
            <div className="px-2 py-1.5 text-zinc-600 text-[10px] font-semibold uppercase tracking-widest">Documentação</div>
            {docLinks.map(({ label, icon: Icon }) => (
              <button
                key={label}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs text-zinc-700 hover:text-zinc-400 hover:bg-zinc-900/50 transition-all"
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* Footer: user */}
      <div className="border-t border-zinc-800/50 p-3 space-y-2">
        {!collapsed && (
          <button
            onClick={() => handleNavigate('settings')}
            className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-zinc-900 transition-all group"
          >
            <div className="w-7 h-7 bg-zinc-800 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
              {user?.user_metadata?.avatar_url ? (
                <img src={user.user_metadata.avatar_url} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-3.5 h-3.5 text-zinc-400" />
              )}
            </div>
            <div className="flex-1 min-w-0 text-left">
              <div className="text-zinc-300 text-xs font-medium truncate">{displayEmail}</div>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={(e) => { e.stopPropagation(); signOut(); }} className="p-1 text-zinc-600 hover:text-zinc-300 transition-colors" title="Sair">
                <LogOut className="w-3 h-3" />
              </button>
              <Settings className="w-3 h-3 text-zinc-600" />
            </div>
          </button>
        )}

        {!isMobile && (
          <button
            onClick={onToggleCollapse}
            className="w-full flex items-center justify-center p-1.5 text-zinc-700 hover:text-zinc-400 hover:bg-zinc-900 rounded-xl transition-all"
          >
            <ChevronRight className={`w-4 h-4 transition-transform ${collapsed ? '' : 'rotate-180'}`} />
          </button>
        )}
      </div>
    </>
  );

  // Mobile: drawer overlay
  if (isMobile) {
    return (
      <>
        {collapsed ? null : (
          <div
            className="fixed inset-0 bg-black/60 z-40 md:hidden"
            onClick={onToggleCollapse}
          />
        )}
        <aside
          className={`fixed md:hidden top-0 left-0 h-full bg-[#0a0a0c] border-r border-zinc-800/50 z-50 transition-transform duration-300 w-[260px] flex flex-col flex-shrink-0 ${
            collapsed ? '-translate-x-full' : 'translate-x-0'
          }`}
        >
          {sidebarContent}
        </aside>
      </>
    );
  }

  // Desktop: static sidebar
  return (
    <aside className={`hidden md:flex flex-col h-full bg-[#0a0a0c] border-r border-zinc-800/50 transition-all duration-300 flex-shrink-0 ${collapsed ? 'w-14' : 'w-[230px]'}`}>
      {sidebarContent}
    </aside>
  );
}
