/*
# Create roleplay platform tables (DreamGen-style)

1. Overview
This migration creates the core data model for an AI roleplay platform inspired by DreamGen.
The app requires sign-in (email/password via Supabase Auth), so all tables are owner-scoped
with `user_id` columns and RLS policies using `auth.uid()`.

2. New Tables
- `scenarios`: User-created roleplay scenarios (worlds/characters/plot/openings).
  - id (uuid PK)
  - user_id (uuid, owner, defaults to auth.uid())
  - title (text, not null)
  - description (text)
  - plot (jsonb): { context, style, history }
  - characters (jsonb): array of character objects
  - openings (text[]): list of opening lines
  - examples (text[]): example interactions
  - nsfw (boolean, default false)
  - created_at, updated_at (timestamptz)
- `personas`: User-created personas (the "you" character).
  - id (uuid PK)
  - user_id (uuid, owner)
  - name (text, not null)
  - description (text)
  - created_at, updated_at (timestamptz)
- `chat_sessions`: Active chat sessions tied to a scenario.
  - id (uuid PK)
  - user_id (uuid, owner)
  - scenario_id (uuid FK -> scenarios, nullable, cascade delete)
  - persona_id (uuid FK -> personas, nullable, set null on delete)
  - title (text, not null)
  - current_context (jsonb): running context for the AI
  - nsfw (boolean, default false)
  - created_at, updated_at (timestamptz)
- `messages`: Messages within a chat session.
  - id (uuid PK)
  - session_id (uuid FK -> chat_sessions, cascade delete)
  - user_id (uuid, owner, for direct ownership checks)
  - role (text: 'system'|'user'|'assistant')
  - content (text, not null)
  - type (text: 'message'|'narrative'|'instruction'|'system'|'opening')
  - created_at (timestamptz)

3. Indexes
- messages: session_id, created_at
- scenarios: user_id, created_at
- chat_sessions: user_id, created_at

4. Security (RLS)
- All tables enable RLS.
- Owner-scoped CRUD policies (auth.uid() = user_id) for select/insert/update/delete.
- messages ownership checked via session_id -> chat_sessions.user_id AND direct user_id column.
- user_id columns default to auth.uid() so inserts omitting user_id succeed.
*/

-- scenarios
CREATE TABLE IF NOT EXISTS scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  plot jsonb DEFAULT '{}'::jsonb,
  characters jsonb DEFAULT '[]'::jsonb,
  openings text[] DEFAULT '{}',
  examples text[] DEFAULT '{}',
  nsfw boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE scenarios ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_scenarios_user_id ON scenarios(user_id);
CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios(created_at DESC);

DROP POLICY IF EXISTS "select_own_scenarios" ON scenarios;
CREATE POLICY "select_own_scenarios" ON scenarios FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_scenarios" ON scenarios;
CREATE POLICY "insert_own_scenarios" ON scenarios FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_scenarios" ON scenarios;
CREATE POLICY "update_own_scenarios" ON scenarios FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_scenarios" ON scenarios;
CREATE POLICY "delete_own_scenarios" ON scenarios FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- personas
CREATE TABLE IF NOT EXISTS personas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE personas ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_personas_user_id ON personas(user_id);

DROP POLICY IF EXISTS "select_own_personas" ON personas;
CREATE POLICY "select_own_personas" ON personas FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_personas" ON personas;
CREATE POLICY "insert_own_personas" ON personas FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_personas" ON personas;
CREATE POLICY "update_own_personas" ON personas FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_personas" ON personas;
CREATE POLICY "delete_own_personas" ON personas FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- chat_sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  scenario_id uuid REFERENCES scenarios(id) ON DELETE CASCADE,
  persona_id uuid REFERENCES personas(id) ON DELETE SET NULL,
  title text NOT NULL,
  current_context jsonb DEFAULT '{}'::jsonb,
  nsfw boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_created_at ON chat_sessions(created_at DESC);

DROP POLICY IF EXISTS "select_own_chat_sessions" ON chat_sessions;
CREATE POLICY "select_own_chat_sessions" ON chat_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_chat_sessions" ON chat_sessions;
CREATE POLICY "insert_own_chat_sessions" ON chat_sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_chat_sessions" ON chat_sessions;
CREATE POLICY "update_own_chat_sessions" ON chat_sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_chat_sessions" ON chat_sessions;
CREATE POLICY "delete_own_chat_sessions" ON chat_sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- messages
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('system','user','assistant')),
  content text NOT NULL,
  type text NOT NULL DEFAULT 'message' CHECK (type IN ('message','narrative','instruction','system','opening')),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);

DROP POLICY IF EXISTS "select_own_messages" ON messages;
CREATE POLICY "select_own_messages" ON messages FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_messages" ON messages;
CREATE POLICY "insert_own_messages" ON messages FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_messages" ON messages;
CREATE POLICY "update_own_messages" ON messages FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_messages" ON messages;
CREATE POLICY "delete_own_messages" ON messages FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- updated_at trigger helper
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_scenarios_updated_at ON scenarios;
CREATE TRIGGER trg_scenarios_updated_at BEFORE UPDATE ON scenarios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_personas_updated_at ON personas;
CREATE TRIGGER trg_personas_updated_at BEFORE UPDATE ON personas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_chat_sessions_updated_at ON chat_sessions;
CREATE TRIGGER trg_chat_sessions_updated_at BEFORE UPDATE ON chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();