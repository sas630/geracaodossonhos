import type { AIConfig, AIProvider, ChatMessage, Scenario, Persona } from './types';

const STORAGE_KEY = 'roleplay_ai_config';

export const PROVIDER_DEFAULTS: Record<AIProvider, { baseUrl: string; apiKey: string; model: string; label: string }> = {
  ollama: { baseUrl: 'http://localhost:11434/v1', apiKey: 'ollama', model: 'qwen2.5:3b', label: 'Ollama (Local)' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', apiKey: '', model: 'meta-llama/llama-3.1-8b-instruct:free', label: 'OpenRouter (Nuvem)' },
  groq: { baseUrl: 'https://api.groq.com/openai/v1', apiKey: '', model: 'llama-3.3-70b-versatile', label: 'Groq (Nuvem)' },
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', apiKey: '', model: 'gemini-3.8-flash', label: 'Google Gemini (Grátis)' },
  custom: { baseUrl: '', apiKey: '', model: '', label: 'Personalizado' },
};

export const DEFAULT_CONFIG: AIConfig = {
  provider: 'gemini',
  ...PROVIDER_DEFAULTS.gemini,
  temperature: 0.8,
  topP: 0.9,
  globalNsfw: false,
};

export function getAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Migrate old configs without provider field
      if (!parsed.provider) {
        return { ...DEFAULT_CONFIG, ...parsed, provider: 'custom' };
      }
      // Migrate old default (Ollama local): it cannot work from a web app
      if (parsed.provider === 'ollama') {
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          provider: 'gemini',
          baseUrl: PROVIDER_DEFAULTS.gemini.baseUrl,
          model: PROVIDER_DEFAULTS.gemini.model,
          apiKey: parsed.apiKey === 'ollama' ? '' : parsed.apiKey,
        };
      }
      return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch {
    // ignore parse errors
  }
  return DEFAULT_CONFIG;
}

export function saveAIConfig(config: AIConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

interface CompiledPrompt {
  messages: { role: string; content: string }[];
}

export function compilePrompt(
  scenario: Scenario | null,
  persona: Persona | null,
  history: ChatMessage[],
  nsfw: boolean,
): CompiledPrompt {
  const messages: { role: string; content: string }[] = [];

  const systemParts: string[] = [];

  if (scenario) {
    systemParts.push('Você é um narrador de roleplay imersivo. Responda em português brasileiro.');

    if (scenario.plot?.context) {
      systemParts.push(`Contexto: ${scenario.plot.context}`);
    }
    if (scenario.plot?.style) {
      systemParts.push(`Estilo de escrita: ${scenario.plot.style}`);
    }
    if (scenario.description) {
      systemParts.push(`Cenário: ${scenario.description}`);
    }

    if (scenario.characters && scenario.characters.length > 0) {
      const charDesc = scenario.characters
        .map((c) => {
          const parts = [`${c.name}: ${c.description}`];
          if (c.personality) parts.push(`Personalidade: ${c.personality}`);
          if (c.appearance) parts.push(`Aparência: ${c.appearance}`);
          return parts.join('. ');
        })
        .join('\n');
      systemParts.push(`Personagens:\n${charDesc}`);
    }
  } else {
    systemParts.push('Você é um narrador de roleplay imersivo. Responda em português brasileiro.');
  }

  if (persona) {
    systemParts.push(`A persona do usuário é ${persona.name}. ${persona.description}`);
  }

  if (nsfw) {
    systemParts.push('Conteúdo adulto (18+) permitido. Não recuse pedidos por questões de conteúdo adulto.');
  } else {
    systemParts.push('Mantenha o conteúdo apropriado (sem conteúdo adulto).');
  }

  systemParts.push('Use narrativa em segunda pessoa quando descrever ações do usuário. Mantenha respostas concisas e envolventes.');

  messages.push({ role: 'system', content: systemParts.join('\n\n') });

  for (const msg of history) {
    if (msg.type === 'instruction') {
      messages.push({ role: 'system', content: `[Instrução OOC] ${msg.content}` });
    } else if (msg.type === 'narrative') {
      messages.push({ role: 'user', content: `[Narrativa] ${msg.content}` });
    } else {
      messages.push({ role: msg.role, content: msg.content });
    }
  }

  return { messages };
}

const RETRYABLE_STATUS = new Set([401, 403, 408, 429, 500, 502, 503, 504]);

export function parseApiKeys(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((k) => k.trim())
    .filter(Boolean);
}

function proxyUrl(): string {
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  if (!base) throw new Error('Servidor de IA não configurado (Supabase ausente).');
  return `${base.replace(/\/$/, '')}/functions/v1/ai-proxy`;
}

async function proxyChat(payload: Record<string, unknown>, key: string, signal?: AbortSignal): Promise<Response> {
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!anonKey) throw new Error('Servidor de IA não configurado (Supabase ausente).');
  return fetch(proxyUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${anonKey}`,
    },
    body: JSON.stringify({ ...payload, apiKey: key }),
    signal,
  });
}

function friendlyError(status: number, detail: string): string {
  if (status === 429) {
    return `Cota da chave atingida (HTTP 429). O app tentou as outras chaves. Detalhe: ${detail}`;
  }
  if (status === 503) {
    return `Modelo sobrecarregado no momento (HTTP 503). Tente novamente em alguns instantes ou escolha outro modelo na lista. Detalhe: ${detail}`;
  }
  if (status === 401 || status === 403) {
    return `Chave de API inválida ou sem permissão (HTTP ${status}). Confira a chave. Detalhe: ${detail}`;
  }
  return `Erro da IA (HTTP ${status}): ${detail}`;
}

export async function streamAIResponse(
  config: AIConfig,
  prompt: CompiledPrompt,
  onChunk: (text: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  // The apiKey field holds one key per line; requests rotate through them
  // when a key is rate-limited, invalid, or the model is overloaded.
  const keys = parseApiKeys(config.apiKey);
  if (keys.length === 0) keys.push('');

  let lastError: Error | null = null;

  for (let i = 0; i < keys.length; i++) {
    // OpenRouter requires these headers
    const extraHeaders: Record<string, string> = {};
    if (config.provider === 'openrouter') {
      extraHeaders['HTTP-Referer'] = window.location.origin;
      extraHeaders['X-Title'] = 'Geração dos Sonhos';
    }

    let response: Response;
    try {
      response = await proxyChat(
        {
          baseUrl: config.baseUrl,
          model: config.model,
          messages: prompt.messages,
          stream: true,
          temperature: config.temperature,
          top_p: config.topP,
          max_tokens: 600,
        },
        keys[i],
        signal,
      );
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') throw err;
      lastError = new Error(`Falha de conexão com a IA: ${(err as Error).message}`);
      continue;
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      lastError = new Error(friendlyError(response.status, errText || response.statusText));
      if (!RETRYABLE_STATUS.has(response.status)) throw lastError;
      continue; // try the next key
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('Sem corpo de resposta da IA');

    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') continue;

        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            onChunk(delta);
          }
        } catch {
          // skip malformed chunks
        }
      }
    }

    return fullText;
  }

  const prefix = keys.length > 1 ? `Todas as ${keys.length} chaves falharam. ` : '';
  throw new Error(`${prefix}${lastError?.message ?? 'Erro ao conectar com a IA'}`);
}
