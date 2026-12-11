import { useState, useEffect } from 'react';
import { Menu } from 'lucide-react';
import { AuthProvider, useAuth } from '@/lib/auth';
import AuthPage from '@/pages/AuthPage';
import Sidebar, { type NavPage } from '@/components/Sidebar';
import HomePage from '@/pages/HomePage';
import LibraryPage from '@/pages/LibraryPage';
import SessionsPage from '@/pages/SessionsPage';
import PersonasPage from '@/pages/PersonasPage';
import SettingsPage from '@/pages/SettingsPage';
import ChatPage from '@/pages/ChatPage';
import ScenarioEditor from '@/pages/ScenarioEditor';
import NewSessionModal from '@/components/NewSessionModal';
import type { Scenario, ChatSession, Persona } from '@/lib/types';
import { supabase, supabaseConfigured } from '@/lib/supabase';

function AppShell() {
  const { loading, user } = useAuth();
  const [page, setPage] = useState<NavPage>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [editingScenario, setEditingScenario] = useState<Scenario | null | 'new'>(null);
  const [showNewSession, setShowNewSession] = useState(false);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [sessionsKey, setSessionsKey] = useState(0);

  const loadScenarios = async () => {
    if (!supabaseConfigured) return;
    const { data } = await supabase.from('scenarios').select('*').order('updated_at', { ascending: false });
    if (data) setScenarios(data as Scenario[]);
  };

  const loadPersonas = async () => {
    if (!supabaseConfigured) return;
    const { data } = await supabase.from('personas').select('*').order('created_at', { ascending: false });
    if (data) setPersonas(data as Persona[]);
  };

  useEffect(() => {
    if (user) { loadScenarios(); loadPersonas(); }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0d0f] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-zinc-800 border-t-purple-500 rounded-full animate-spin" />
          <span className="text-zinc-700 text-sm">Carregando...</span>
        </div>
      </div>
    );
  }

  if (!user && supabaseConfigured) return <AuthPage />;

  // Active chat: sidebar stays but collapsed, full-width chat on the right
  if (activeSession) {
    return (
      <div className="h-screen flex overflow-hidden bg-[#0d0d0f]">
        <Sidebar
          currentPage={page}
          onNavigate={(p) => { setPage(p); setActiveSession(null); }}
          onNewScenario={() => { setEditingScenario('new'); setActiveSession(null); }}
          onNewSession={() => setShowNewSession(true)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />
        <div className="flex-1 flex overflow-hidden">
          <ChatPage
            session={activeSession}
            onBack={() => { setActiveSession(null); setPage('sessions'); }}
            onBranch={async (fromMessageId) => {
              if (!supabaseConfigured) return;
              const { data: newSession } = await supabase.from('chat_sessions').insert({
                title: activeSession.title,
                scenario_id: activeSession.scenario_id,
                persona_id: activeSession.persona_id,
                nsfw: activeSession.nsfw,
              }).select().maybeSingle();
              if (!newSession) return;
              const { data: oldMessages } = await supabase.from('messages')
                .select('*')
                .eq('session_id', activeSession.id)
                .order('created_at', { ascending: true });
              if (oldMessages) {
                const upto = oldMessages.findIndex((m: Record<string, unknown>) => m.id === fromMessageId);
                const toCopy = upto >= 0 ? oldMessages.slice(0, upto + 1) : oldMessages;
                if (toCopy.length > 0) {
                  await supabase.from('messages').insert(
                    toCopy.map((m: Record<string, unknown>) => ({
                      session_id: newSession.id,
                      user_id: newSession.user_id,
                      role: m.role,
                      content: m.content,
                      type: m.type,
                    }))
                  );
                }
              }
              setSessionsKey((k) => k + 1);
              setActiveSession(newSession as ChatSession);
            }}
          />
        </div>
        {showNewSession && (
          <NewSessionModal
            scenarios={scenarios}
            personas={personas}
            onClose={() => setShowNewSession(false)}
            onCreated={(s) => { setShowNewSession(false); setActiveSession(s); setSessionsKey((k) => k + 1); }}
          />
        )}
      </div>
    );
  }

  const handleStartChat = async (scenario: Scenario) => {
    if (!supabaseConfigured) return;
    const { data } = await supabase.from('chat_sessions').insert({
      title: scenario.title,
      scenario_id: scenario.id,
      nsfw: scenario.nsfw,
    }).select().maybeSingle();
    if (data) {
      setSessionsKey((k) => k + 1);
      setActiveSession(data as ChatSession);
    }
  };

  const handleScenarioSaved = async (saved: Scenario) => {
    await loadScenarios();
    setEditingScenario(null);
    // optionally jump straight into a session
    void saved;
  };

  return (
    <div className="h-screen flex overflow-hidden bg-[#0d0d0f]">
      <Sidebar
        currentPage={page}
        onNavigate={setPage}
        onNewScenario={() => setEditingScenario('new')}
        onNewSession={() => setShowNewSession(true)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile top bar with hamburger */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-zinc-800/50 bg-[#0d0d0f]">
          <button
            onClick={() => setSidebarCollapsed(false)}
            className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-all"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-white font-semibold text-sm">Geração dos Sonhos</span>
        </div>
        {page === 'home' && (
          <HomePage
            onNewSession={() => setShowNewSession(true)}
            onNewScenario={() => setEditingScenario('new')}
            onNavigate={setPage}
          />
        )}
        {page === 'library' && (
          <LibraryPage
            onEditScenario={(sc) => setEditingScenario(sc ?? 'new')}
            onStartChat={handleStartChat}
          />
        )}
        {page === 'sessions' && (
          <SessionsPage
            onOpenSession={setActiveSession}
            onNewSession={() => setShowNewSession(true)}
            refreshKey={sessionsKey}
          />
        )}
        {(page === 'stories' || page === 'collections' || page === 'public') && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🚧</span>
              </div>
              <p className="text-zinc-400 font-medium">Em breve</p>
              <p className="text-zinc-600 text-sm mt-1">Esta seção está sendo desenvolvida.</p>
            </div>
          </div>
        )}
        {page === 'personas' && <PersonasPage />}
        {page === 'settings' && <SettingsPage />}
      </main>

      {editingScenario !== null && (
        <ScenarioEditor
          scenario={editingScenario === 'new' ? null : editingScenario}
          onClose={() => setEditingScenario(null)}
          onSaved={handleScenarioSaved}
        />
      )}

      {showNewSession && (
        <NewSessionModal
          scenarios={scenarios}
          personas={personas}
          onClose={() => setShowNewSession(false)}
          onCreated={(s) => {
            setShowNewSession(false);
            setSessionsKey((k) => k + 1);
            setActiveSession(s);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
