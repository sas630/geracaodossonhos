import { useState } from 'react';
import { Moon, Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function AuthPage() {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password] = useState('miebia');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    if (isLogin) {
      const { error: err } = await signIn(email, password);
      if (err) setError(err);
    } else {
      const { error: err } = await signUp(email, password);
      if (err) setError(err);
      else setSuccess('Conta criada! Você já pode entrar.');
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    setError(null);
    const { error: err } = await signInWithGoogle();
    if (err) { setError(err); setGoogleLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0f] flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex flex-col justify-between w-5/12 bg-gradient-to-br from-[#0d0d0f] via-[#110f1c] to-[#0d0d0f] border-r border-zinc-800/40 p-12 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-24 left-16 w-72 h-72 bg-purple-900/10 rounded-full blur-3xl" />
          <div className="absolute bottom-24 right-8 w-96 h-96 bg-violet-950/15 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <Moon className="w-7 h-7 text-purple-400" strokeWidth={1.5} />
          <div>
            <div className="text-white font-bold text-lg leading-tight">Geração dos Sonhos</div>
            <div className="text-zinc-600 text-xs">Liberte a sua imaginação.</div>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <div>
            <span className="text-xs font-semibold text-purple-400 uppercase tracking-widest">Roleplay com IA</span>
            <h2 className="text-5xl font-bold text-white mt-3 leading-tight">
              Histórias<br />
              <span className="bg-gradient-to-r from-purple-400 to-violet-300 bg-clip-text text-transparent">
                sem limites.
              </span>
            </h2>
            <p className="text-zinc-400 text-base mt-4 leading-relaxed max-w-xs">
              Crie mundos, dê vida a personagens e viva aventuras únicas — completamente gratuito e sem restrições de tokens.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 max-w-xs">
            {[['Cenários', 'Ilimitados'], ['Tokens', 'Sem limite'], ['Personagens', 'Ilimitados'], ['Sessões', 'Ilimitadas']].map(([label, value]) => (
              <div key={label} className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
                <div className="text-white font-semibold text-sm">{value}</div>
                <div className="text-zinc-600 text-xs mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-zinc-700 text-xs">100% gratuito · Sem anúncios · Sem rastreamento</div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <Moon className="w-6 h-6 text-purple-400" strokeWidth={1.5} />
            <span className="text-white font-bold text-lg">Geração dos Sonhos</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-white">
              {isLogin ? 'Bem-vindo de volta' : 'Criar conta gratuita'}
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              {isLogin ? 'Entre para continuar suas histórias.' : 'Comece a criar suas histórias hoje.'}
            </p>
          </div>

          {/* Google sign-in */}
          <button
            onClick={handleGoogle}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-zinc-600 rounded-xl text-white text-sm font-medium transition-all disabled:opacity-60"
          >
            {googleLoading ? (
              <div className="w-4 h-4 border-2 border-zinc-600 border-t-white rounded-full animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            Continuar com Google
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-zinc-800" />
            <span className="text-zinc-600 text-xs">ou</span>
            <div className="flex-1 h-px bg-zinc-800" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 transition-all text-sm"
              />
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Senha</label>
              <div className="relative">
                <input
                  type="text"
                  value="miebia"
                  readOnly
                  className="w-full bg-zinc-900/60 border border-zinc-800 rounded-xl px-4 py-3 pr-12 text-zinc-500 cursor-not-allowed text-sm"
                />
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
              </div>
              <p className="text-zinc-600 text-xs mt-1.5">Senha fixa do sistema — não pode ser alterada.</p>
            </div>

            {error && <div className="bg-red-950/40 border border-red-800/50 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>}
            {success && <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-xl px-4 py-3 text-emerald-400 text-sm">{success}</div>}

            <button type="submit" disabled={loading} className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm">
              {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {isLogin ? 'Entrar' : 'Criar conta'}
            </button>
          </form>

          <div className="text-center text-sm text-zinc-600">
            {isLogin ? 'Não tem uma conta?' : 'Já tem uma conta?'}{' '}
            <button onClick={() => { setIsLogin(!isLogin); setError(null); setSuccess(null); }} className="text-purple-400 hover:text-purple-300 font-medium transition-colors">
              {isLogin ? 'Criar conta grátis' : 'Entrar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
