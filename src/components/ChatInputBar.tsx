import { useState } from 'react';
import { MessageSquare, BookOpen, Wand2, Send, Plus, MoreHorizontal, Loader2 } from 'lucide-react';

export type InputMode = 'message' | 'narrative' | 'instruction';

interface ChatInputBarProps {
  onSend: (text: string, mode: InputMode) => void;
  disabled?: boolean;
  loading?: boolean;
}

const modeDetails = {
  message: { label: 'Mensagem', desc: 'Interprete um dos personagens.', icon: MessageSquare },
  narrative: { label: 'Narrativa', desc: 'Adicione um elemento narrativo.', icon: BookOpen },
  instruction: { label: 'Instrução', desc: 'Diga à IA o que fazer (OOC).', icon: Wand2 },
};

export default function ChatInputBar({ onSend, disabled, loading }: ChatInputBarProps) {
  const [mode, setMode] = useState<InputMode>('message');
  const [input, setInput] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const CurrentIcon = modeDetails[mode].icon;

  const handleSend = () => {
    if (!input.trim() || disabled) return;
    onSend(input, mode);
    setInput('');
  };

  return (
    <div className="relative w-full max-w-3xl mx-auto bg-[#18181b] border border-[#27272a] rounded-2xl p-3 shadow-2xl text-zinc-200">
      {dropdownOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
          <div className="absolute bottom-full mb-2 left-0 w-72 bg-[#121214] border border-[#27272a] rounded-xl shadow-xl overflow-hidden z-50 p-1">
            {(Object.keys(modeDetails) as InputMode[]).map((m) => {
              const Icon = modeDetails[m].icon;
              return (
                <button
                  key={m}
                  onClick={() => { setMode(m); setDropdownOpen(false); }}
                  className={`w-full flex items-start gap-3 p-3 rounded-lg text-left transition-colors ${
                    mode === m ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-900 text-zinc-400'
                  }`}
                >
                  <Icon className="w-5 h-5 mt-0.5 text-purple-400" />
                  <div>
                    <div className="font-medium text-sm text-zinc-200">{modeDetails[m].label}</div>
                    <div className="text-xs text-zinc-500">{modeDetails[m].desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={
          mode === 'message' ? 'Escreva sua mensagem ou ação (*olhar ao redor*)...' :
          mode === 'narrative' ? 'Descreva a mudança no ambiente ou cenário...' :
          'Diga à IA o que deve acontecer a seguir (Instrução)...'
        }
        className="w-full bg-transparent resize-none focus:outline-none text-zinc-100 placeholder-zinc-600 min-h-[80px] max-h-[200px] text-sm px-2"
        rows={3}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
          }
        }}
      />

      <div className="flex items-center justify-between pt-2 border-t border-[#27272a]/50">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#202024] hover:bg-zinc-800 border border-zinc-700/50 rounded-lg text-xs font-medium text-zinc-300 transition-colors"
          >
            <CurrentIcon className="w-3.5 h-3.5 text-purple-400" />
            <span>{modeDetails[mode].label}</span>
          </button>

          <button className="p-2 text-zinc-500 hover:text-zinc-300 rounded-lg transition-colors">
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 text-zinc-500 hover:text-zinc-300 rounded-lg transition-colors">
            <MoreHorizontal className="w-4 h-4" />
          </button>
          <button
            onClick={handleSend}
            disabled={disabled || loading || !input.trim()}
            className="p-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors shadow-lg shadow-purple-900/20 flex items-center justify-center w-9 h-9"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
