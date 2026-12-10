import { useState, useRef, useEffect } from 'react';
import { Moon, Swords, BookOpen, ImagePlus, MessageSquare, Wand2, HelpCircle, ChevronDown, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';

interface HomePageProps {
  onNewSession: () => void;
  onNewScenario: () => void;
  onNavigate: (page: string) => void;
}

const news = [
  {
    tag: 'NOTÍCIAS',
    headline: '#tldr2026 Concurso de Cenários',
    body: 'Estamos lançando um concurso de criação de cenários! Crie o melhor cenário de roleplay e ganhe destaque na plataforma. Os melhores trabalhos serão apresentados na nossa galeria pública e seus autores receberão reconhecimento especial da comunidade.',
    action: 'Leia as regras do concurso',
  },
  {
    tag: 'NOVIDADE',
    headline: 'Suporte a modelos locais via Ollama',
    body: 'A plataforma agora suporta modelos de linguagem locais via Ollama! Conecte-se ao seu modelo preferido sem custo algum. Configure a URL base em Configurações e tenha total privacidade nas suas histórias.',
    action: 'Ver configurações',
  },
];

interface DropdownItem {
  icon: React.ElementType;
  label: string;
  desc: string;
  action?: () => void;
}

function ActionDropdown({ label, icon: Icon, items }: { label: string; icon: React.ElementType; items: DropdownItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 px-5 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 hover:border-zinc-600 rounded-xl text-white text-sm font-medium transition-all group"
      >
        <Icon className="w-4 h-4 text-zinc-400 group-hover:text-purple-400 transition-colors" />
        {label}
        <ChevronDown className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full mt-2 left-0 min-w-[280px] bg-[#141416] border border-zinc-800 rounded-2xl shadow-2xl shadow-black/50 z-50 overflow-hidden py-1.5">
          {items.map((item, i) => {
            const ItemIcon = item.icon;
            return (
              <button
                key={i}
                onClick={() => { item.action?.(); setOpen(false); }}
                className="w-full flex items-start gap-3 px-4 py-3 hover:bg-zinc-800/60 transition-colors text-left group"
              >
                <div className="w-8 h-8 bg-zinc-800 group-hover:bg-zinc-700 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors">
                  <ItemIcon className="w-4 h-4 text-zinc-400 group-hover:text-purple-400 transition-colors" />
                </div>
                <div>
                  <div className="text-zinc-200 text-sm font-medium">{item.label}</div>
                  <div className="text-zinc-600 text-xs mt-0.5">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function HomePage({ onNewSession, onNewScenario }: HomePageProps) {
  const [newsIdx, setNewsIdx] = useState(0);
  const current = news[newsIdx];

  const rpgItems: DropdownItem[] = [
    { icon: Swords, label: 'Cenários de RPG públicos', desc: 'Explore cenários criados pela comunidade.' },
    { icon: Wand2, label: 'Criar novo RPG', desc: 'Monte um cenário do zero.', action: onNewScenario },
    { icon: MessageSquare, label: 'Criar com o assistente', desc: 'Use a IA para montar o cenário.', action: onNewScenario },
    { icon: HelpCircle, label: 'Guia de como jogar RPG', desc: 'Aprenda a criar histórias incríveis.' },
  ];

  const storyItems: DropdownItem[] = [
    { icon: BookOpen, label: 'Suas histórias', desc: 'Continue uma história em andamento.' },
    { icon: Wand2, label: 'Nova história', desc: 'Comece uma narrativa colaborativa com a IA.', action: onNewSession },
  ];

  const imageItems: DropdownItem[] = [
    { icon: ImagePlus, label: 'Gerar imagem', desc: 'Crie arte com IA para seus cenários.' },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center py-8 md:py-16 px-4 md:px-8 text-center">
        <div className="flex items-center gap-3 mb-8">
          <Moon className="w-10 h-10 text-purple-400" strokeWidth={1.5} />
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-white mb-4 leading-tight">
          <span className="bg-gradient-to-r from-purple-400 via-violet-300 to-purple-400 bg-clip-text text-transparent">
            Geração
          </span>{' '}
          dos Sonhos
        </h1>

        <p className="text-zinc-400 text-base md:text-lg mb-8 md:mb-10 max-w-md">
          Liberte a sua imaginação. Roleplay, histórias e aventuras sem limites — 100% gratuito.
        </p>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3 mb-6">
          <ActionDropdown label="Interpretação de papéis" icon={Swords} items={rpgItems} />
          <ActionDropdown label="Escrita de histórias" icon={BookOpen} items={storyItems} />
          <ActionDropdown label="Geração de Imagens" icon={ImagePlus} items={imageItems} />

          <a
            href="https://discord.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-5 py-3 bg-[#5865F2] hover:bg-[#4752C4] rounded-xl text-white text-sm font-medium transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.003.019.012.037.023.05a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
            </svg>
            Entre no nosso Discord!
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>
        </div>
      </div>

      {/* News card */}
      <div className="px-4 md:px-8 pb-10 flex justify-center">
        <div className="w-full max-w-xl bg-[#141416] border border-zinc-800/80 rounded-2xl overflow-hidden">
          <div className="px-6 py-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[10px] font-bold text-purple-400 bg-purple-400/10 border border-purple-400/20 rounded-full px-2.5 py-0.5 tracking-widest">
                {current.tag}
              </span>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">{current.headline}</h3>
            <p className="text-zinc-500 text-sm leading-relaxed">{current.body}</p>
            <button className="mt-4 text-purple-400 hover:text-purple-300 text-sm font-medium flex items-center gap-1.5 transition-colors">
              {current.action}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Nav dots */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-zinc-800/60">
            <div className="flex items-center gap-2">
              {news.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setNewsIdx(i)}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${i === newsIdx ? 'bg-purple-400 w-4' : 'bg-zinc-700 hover:bg-zinc-500'}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setNewsIdx((i) => (i - 1 + news.length) % news.length)}
                className="p-1.5 text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-all"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setNewsIdx((i) => (i + 1) % news.length)}
                className="p-1.5 text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-all"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
