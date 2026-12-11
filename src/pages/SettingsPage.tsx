import { useState, useEffect } from 'react';
import {
  Save, PlugZap, Eye, EyeOff, CheckCircle2, AlertCircle,
  Cloud, HardDrive, ExternalLink, Sliders, Shield, Zap,
} from 'lucide-react';
import { getAIConfig, saveAIConfig, parseApiKeys, DEFAULT_CONFIG, PROVIDER_DEFAULTS } from '@/lib/ai';
import type { AIConfig, AIProvider } from '@/lib/types';

const PROVIDER_INFO: Record<AIProvider, { icon: typeof HardDrive; description: string; signupUrl?: string; models: { id: string; label: string; hint: string }[] }> = {
  ollama: {
    icon: HardDrive,
    description: 'Roda no seu computador. Gratuito e privado, mas precisa de configuração.',
    models: [
      { id: 'qwen2.5:3b', label: 'Qwen 2.5 3B', hint: 'Rápido e leve' },
      { id: 'llama3.1', label: 'Llama 3.1', hint: 'Equilibrado' },
      { id: 'mistral', label: 'Mistral', hint: 'Versátil' },
      { id: 'phi3', label: 'Phi 3', hint: 'Leve' },
      { id: 'gemma2', label: 'Gemma 2', hint: 'Qualidade' },
    ],
  },
  openrouter: {
    icon: Cloud,
    description: 'Serviço na nuvem com vários modelos gratuitos. Precisa de uma chave de API.',
    signupUrl: 'https://openrouter.ai/keys',
    models: [
      { id: 'meta-llama/llama-3.1-8b-instruct:free', label: 'Llama 3.1 8B (Grátis)', hint: 'Rápido' },
      { id: 'google/gemma-2-9b-it:free', label: 'Gemma 2 9B (Grátis)', hint: 'Qualidade' },
      { id: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B (Grátis)', hint: 'Versátil' },
      { id: 'deepseek/deepseek-chat:free', label: 'DeepSeek Chat (Grátis)', hint: 'Conversa' },
      { id: 'qwen/qwen-2-7b-instruct:free', label: 'Qwen 2 7B (Grátis)', hint: 'Multilíngue' },
    ],
  },
  groq: {
    icon: Zap,
    description: 'Serviço na nuvem ultrarrápido e gratuito. Precisa de uma chave de API.',
    signupUrl: 'https://console.groq.com/keys',
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B (Grátis)', hint: 'Melhor qualidade' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B (Grátis, rápido)', hint: 'Muito rápido' },
      { id: 'gemma2-9b-it', label: 'Gemma 2 9B (Grátis)', hint: 'Equilibrado' },
      { id: 'llama-3.2-90b-text-preview', label: 'Llama 3.2 90B (Grátis)', hint: 'Grande' },
      { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B (Grátis)', hint: 'Versátil' },
    ],
  },
  gemini: {
    icon: Zap,
    description: 'Google AI Studio. 1.500 mensagens gratuitas por dia por chave. Você pode colar várias chaves (uma por linha) para multiplicar a cota.',
    signupUrl: 'https://aistudio.google.com/apikey',
    models: [
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Grátis)', hint: 'Mais recente' },
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Grátis)', hint: 'Estável' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite (Grátis)', hint: 'Mais leve e rápido' },
      { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash Lite (Grátis)', hint: 'Econômico' },
    ],
  },
  custom: {
    icon: PlugZap,
    description: 'Configure manualmente qualquer API compatível com OpenAI.',
    models: [],
  },
};

export default function SettingsPage() {
  const [config, setConfig] = useState<AIConfig>(DEFAULT_CONFIG);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'ok' | 'error' | null>(null);
  const [testMsg, setTestMsg] = useState('');

  useEffect(() => {
    const loaded = getAIConfig();
    // For known providers, always restore the correct baseUrl in case
    // an older version of the app saved an empty or stale value.
    if (loaded.provider !== 'custom') {
      loaded.baseUrl = PROVIDER_DEFAULTS[loaded.provider].baseUrl;
    }
    setConfig(loaded);
  }, []);

  const handleProviderChange = (provider: AIProvider) => {
    const defaults = PROVIDER_DEFAULTS[provider];
    setConfig((prev) => ({
      ...prev,
      provider,
      baseUrl: defaults.baseUrl,
      apiKey: defaults.apiKey,
      model: defaults.model,
    }));
    setTestResult(null);
  };

  const handleSave = () => {
    saveAIConfig(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    setTestMsg('');

    if (!config.baseUrl.trim()) {
      setTestResult('error');
      setTestMsg('A URL Base da API está vazia. Selecione um provedor acima para preenchê-la automaticamente.');
      setTesting(false);
      return;
    }
    if (config.provider !== 'ollama' && parseApiKeys(config.apiKey).length === 0) {
      setTestResult('error');
      setTestMsg('A chave de API está vazia. Cole sua chave antes de testar.');
      setTesting(false);
      return;
    }

    const keys = config.provider === 'ollama' ? ['ollama'] : parseApiKeys(config.apiKey);
    const url = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`;

    try {
      let lastError = 'Erro desconhecido';

      for (let i = 0; i < keys.length; i++) {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${keys[i]}`,
        };
        if (config.provider === 'openrouter') {
          headers['HTTP-Referer'] = window.location.origin;
          headers['X-Title'] = 'Geração dos Sonhos';
        }

        try {
          const res = await fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              model: config.model,
              messages: [{ role: 'user', content: 'Diga apenas: "ok"' }],
              max_tokens: 10,
              stream: false,
            }),
            signal: AbortSignal.timeout(15000),
          });

          if (!res.ok) {
            const txt = await res.text().catch(() => '');
            lastError = `HTTP ${res.status}: ${txt || res.statusText}`;
            continue; // try the next key
          }

          const json = await res.json();
          const content = json.choices?.[0]?.message?.content;
          setTestResult('ok');
          setTestMsg(
            keys.length > 1
              ? `Conectado com a chave ${i + 1} de ${keys.length} — modelo respondeu: "${content ?? 'ok'}"`
              : content ? `Conectado — modelo respondeu: "${content}"` : 'Conexão bem-sucedida!',
          );
          setTesting(false);
          return;
        } catch (err: unknown) {
          lastError = (err as Error).message ?? 'Erro desconhecido';
          if ((err as Error).name === 'AbortError') break;
        }
      }

      setTestResult('error');
      const msg = lastError;
      if (config.provider === 'ollama' && (msg.includes('Failed to fetch') || msg.includes('CORS'))) {
        setTestMsg('Não foi possível conectar ao Ollama. Veja as instruções de CORS abaixo.');
      } else {
        setTestMsg(
          keys.length > 1
            ? `Nenhuma das ${keys.length} chaves funcionou. Último erro: ${msg}`
            : msg,
        );
      }
    } catch (err: unknown) {
      setTestResult('error');
      setTestMsg((err as Error).message ?? 'Erro desconhecido');
    }

    setTesting(false);
  };

  const currentInfo = PROVIDER_INFO[config.provider];
  const isCloud = config.provider === 'openrouter' || config.provider === 'groq' || config.provider === 'gemini';

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div className="px-4 md:px-8 py-5 md:py-6 border-b border-zinc-800/60">
        <h1 className="text-lg md:text-xl font-semibold text-white">Configurações</h1>
        <p className="text-zinc-500 text-sm mt-0.5">Escolha sua IA e ajuste os parâmetros de geração.</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-24">
        <div className="max-w-2xl space-y-8">

          {/* Provider Selection */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-purple-900/20 border border-purple-700/20 rounded-lg flex items-center justify-center">
                <PlugZap className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <h2 className="text-white font-semibold">Provedor de IA</h2>
                <p className="text-zinc-500 text-xs">Escolha como o app se conecta à inteligência artificial</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {(Object.keys(PROVIDER_INFO) as AIProvider[]).map((provider) => {
                const info = PROVIDER_INFO[provider];
                const Icon = info.icon;
                const isActive = config.provider === provider;
                return (
                  <button
                    key={provider}
                    onClick={() => handleProviderChange(provider)}
                    className={`flex items-start gap-3 p-4 rounded-2xl border text-left transition-all ${
                      isActive
                        ? 'bg-purple-900/20 border-purple-600/50 text-white'
                        : 'bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isActive ? 'text-purple-400' : 'text-zinc-600'}`} />
                    <div>
                      <div className="text-sm font-medium">{PROVIDER_DEFAULTS[provider].label}</div>
                      <div className="text-xs text-zinc-600 mt-0.5">{info.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Config fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">URL Base da API</label>
                <input
                  value={config.baseUrl}
                  onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
                  placeholder="http://localhost:11434/v1"
                  readOnly={config.provider !== 'custom'}
                  className={`w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500 transition-colors text-sm ${
                    config.provider !== 'custom' ? 'opacity-60 cursor-not-allowed' : ''
                  }`}
                />
                {config.provider !== 'custom' && (
                  <p className="text-xs text-zinc-600 mt-1.5">Definida automaticamente pelo provedor.</p>
                )}
              </div>

              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">
                  Chaves de API {config.provider === 'ollama' ? '' : '(uma por linha)'}
                </label>
                <div className="relative">
                  <textarea
                    value={showKey ? config.apiKey : config.apiKey.split(/\r?\n/).map((k) => k ? '•'.repeat(Math.min(k.length, 24)) : '').join('\n')}
                    onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                    readOnly={!showKey}
                    onFocus={(e) => { if (!showKey) { setShowKey(true); e.currentTarget.select(); } }}
                    placeholder={config.provider === 'ollama' ? 'ollama' : 'Cole suas chaves aqui, uma por linha:\nAIzaSy...\nAIzaSy...'}
                    rows={3}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 pr-12 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500 transition-colors text-sm font-mono resize-y"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-3 top-3 text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {config.provider !== 'ollama' && (
                  <p className="text-xs text-zinc-600 mt-1.5">
                    {parseApiKeys(config.apiKey).length > 1
                      ? `${parseApiKeys(config.apiKey).length} chaves configuradas — o app troca automaticamente quando uma bate a cota ou falha.`
                      : 'Sua chave fica salva apenas neste navegador. Você pode colar várias chaves (uma por linha) para o app trocar sozinho quando uma bater a cota.'}
                  </p>
                )}
              </div>

              {/* Model dropdown */}
              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">Modelo</label>
                {currentInfo.models.length > 0 ? (
                  <div className="space-y-2">
                    {currentInfo.models.map((m) => {
                      const isActive = config.model === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => setConfig({ ...config, model: m.id })}
                          className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all ${
                            isActive
                              ? 'bg-purple-900/30 border-purple-700/40 text-white'
                              : 'bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-medium">{m.label}</div>
                            <div className="text-xs text-zinc-600 mt-0.5 font-mono">{m.id}</div>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-md ${isActive ? 'bg-purple-800/40 text-purple-300' : 'bg-zinc-800 text-zinc-600'}`}>
                            {m.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    value={config.model}
                    onChange={(e) => setConfig({ ...config, model: e.target.value })}
                    placeholder="nome-do-modelo"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500 transition-colors text-sm"
                  />
                )}
              </div>

              {/* Test result */}
              {testResult && (
                <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm ${
                  testResult === 'ok'
                    ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-400'
                    : 'bg-red-950/30 border-red-800/40 text-red-400'
                }`}>
                  {testResult === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  )}
                  <span>{testMsg}</span>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleTest}
                  disabled={testing}
                  className="flex items-center gap-2 px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-60 text-zinc-200 text-sm rounded-xl transition-colors"
                >
                  {testing ? (
                    <div className="w-4 h-4 border-2 border-zinc-500 border-t-zinc-200 rounded-full animate-spin" />
                  ) : (
                    <PlugZap className="w-4 h-4" />
                  )}
                  Testar Conexão
                </button>

                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-xl transition-colors"
                >
                  {saved ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {saved ? 'Salvo!' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>

          {/* Cloud setup instructions */}
          {isCloud && (
            <div className="bg-blue-950/20 border border-blue-800/30 rounded-2xl p-5 space-y-3">
              <h3 className="text-blue-400 font-medium text-sm flex items-center gap-2">
                <Cloud className="w-4 h-4" />
                Como obter sua chave gratuita
              </h3>
              <ol className="space-y-2 text-zinc-400 text-sm">
                <li className="flex gap-2">
                  <span className="text-blue-400 font-mono font-bold flex-shrink-0">1.</span>
                  Crie uma conta no site do provedor (é grátis).
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400 font-mono font-bold flex-shrink-0">2.</span>
                  Vá até a seção de chaves de API (API Keys).
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400 font-mono font-bold flex-shrink-0">3.</span>
                  Gere uma nova chave e copie.
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-400 font-mono font-bold flex-shrink-0">4.</span>
                  Cole a chave no campo acima.
                </li>
              </ol>
              {currentInfo.signupUrl && (
                <a
                  href={currentInfo.signupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir site para pegar a chave
                </a>
              )}
            </div>
          )}

          {/* Ollama CORS Instructions */}
          {config.provider === 'ollama' && (
            <div className="bg-amber-950/20 border border-amber-800/30 rounded-2xl p-5 space-y-3">
              <h3 className="text-amber-400 font-medium text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Configurando o Ollama para acesso remoto (CORS)
              </h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Como o app roda num endereço web e o Ollama está no seu PC, o navegador bloqueia a conexão por padrão (CORS). Você precisa permitir conexões externas no Ollama:
              </p>
              <ol className="space-y-2.5 text-zinc-400 text-sm">
                <li className="flex gap-2">
                  <span className="text-amber-400 font-mono font-bold flex-shrink-0">1.</span>
                  <div>
                    <p>Feche o Ollama se estiver rodando (clique no ícone na bandeja e saia).</p>
                  </div>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-mono font-bold flex-shrink-0">2.</span>
                  <div>
                    <p>Abra um terminal e rode o Ollama com a variável de ambiente:</p>
                    <div className="mt-1.5 space-y-1">
                      <p className="text-zinc-500 text-xs">Windows (PowerShell):</p>
                      <code className="block text-zinc-300 bg-zinc-800 px-3 py-1.5 rounded-lg text-xs">$env:OLLAMA_ORIGINS="*"; ollama serve</code>
                      <p className="text-zinc-500 text-xs mt-1.5">Mac/Linux:</p>
                      <code className="block text-zinc-300 bg-zinc-800 px-3 py-1.5 rounded-lg text-xs">OLLAMA_ORIGINS="*" ollama serve</code>
                    </div>
                  </div>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-mono font-bold flex-shrink-0">3.</span>
                  <div>
                    <p>Deixe o terminal aberto enquanto usa o app. Volte aqui e clique em "Testar Conexão".</p>
                  </div>
                </li>
              </ol>
            </div>
          )}

          {/* Generation Parameters */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-purple-900/20 border border-purple-700/20 rounded-lg flex items-center justify-center">
                <Sliders className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <h2 className="text-white font-semibold">Parâmetros de geração</h2>
                <p className="text-zinc-500 text-xs">Controle o estilo das respostas da IA</p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Temperature */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-zinc-300">Temperatura</label>
                  <span className="text-sm font-mono text-purple-400 bg-purple-900/20 px-2 py-0.5 rounded-md">{config.temperature.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={config.temperature}
                  onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
                  className="w-full accent-purple-500"
                />
                <p className="text-xs text-zinc-600 mt-1.5">Criatividade. Menor = mais previsível, maior = mais criativo.</p>
              </div>

              {/* Top-P */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-zinc-300">Top-P</label>
                  <span className="text-sm font-mono text-purple-400 bg-purple-900/20 px-2 py-0.5 rounded-md">{config.topP.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={config.topP}
                  onChange={(e) => setConfig({ ...config, topP: parseFloat(e.target.value) })}
                  className="w-full accent-purple-500"
                />
                <p className="text-xs text-zinc-600 mt-1.5">Nucleus sampling. Soma de probabilidades consideradas.</p>
              </div>
            </div>
          </div>

          {/* Adult Content */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-purple-900/20 border border-purple-700/20 rounded-lg flex items-center justify-center">
                <Shield className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <h2 className="text-white font-semibold">Conteúdo adulto</h2>
                <p className="text-zinc-500 text-xs">Controle o tipo de conteúdo permitido</p>
              </div>
            </div>

            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-zinc-200 font-medium">Habilitar modo adulto global</div>
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                    Permite conteúdo explícito nas sessões. Cada cenário pode ter sua própria configuração.
                  </p>
                </div>
                <button
                  onClick={() => setConfig({ ...config, globalNsfw: !config.globalNsfw })}
                  className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
                    config.globalNsfw ? 'bg-purple-600' : 'bg-zinc-700'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                    config.globalNsfw ? 'translate-x-5' : ''
                  }`} />
                </button>
              </div>
            </div>
          </div>

          {/* Save button (bottom) */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-xl transition-colors"
            >
              {saved ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saved ? 'Salvo!' : 'Salvar Configurações'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
