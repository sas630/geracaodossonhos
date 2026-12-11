export interface Scenario {
  id: string;
  user_id: string;
  title: string;
  description: string;
  plot: {
    context?: string;
    style?: string;
    history?: string;
  };
  characters: Character[];
  openings: string[];
  examples: string[];
  nsfw: boolean;
  created_at: string;
  updated_at: string;
}

export interface Character {
  name: string;
  description: string;
  personality?: string;
  appearance?: string;
}

export interface Persona {
  id: string;
  user_id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export type MessageRole = 'system' | 'user' | 'assistant';
export type MessageType = 'message' | 'narrative' | 'instruction' | 'system' | 'opening';

export interface ChatMessage {
  id: string;
  session_id: string;
  user_id: string;
  role: MessageRole;
  content: string;
  type: MessageType;
  created_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  scenario_id: string | null;
  persona_id: string | null;
  title: string;
  current_context: Record<string, unknown>;
  nsfw: boolean;
  created_at: string;
  updated_at: string;
}

export type AIProvider = 'ollama' | 'openrouter' | 'groq' | 'gemini' | 'custom';

export interface AIConfig {
  provider: AIProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  topP: number;
  globalNsfw: boolean;
}
