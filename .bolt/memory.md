# Project memory

## Product intent & audience

- App de roleplay/chat interativo com IA, em português, com suporte a múltiplos provedores de IA.
- Estrutura: menu lateral com Configurações (aba IA), Início/Cenários, criação de roleplays com cenários e personas.
- Fluxo de jogo: escolher cenário → escolher/criar persona → "Iniciar Jogo" → chat.
- Usuário opera em escala alta com múltiplas chaves gratuitas de IA (possui ~20 chaves Gemini).

## Brand personality & voice

- Comunicação em português; tom explicativo, passo a passo e acolhedor.
- Mensagens de erro claras e em português simples, explicando a causa (cota, chave inválida, modelo sobrecarregado, CORS/rede).

## Visual design & UX direction

- Configuração de IA: seletor de provedor em cartões; instruções contextuais ao selecionar provedor.
- Campo de chave de API é área de texto multilinha (uma chave por linha); abre para edição ao clicar quando oculto.
- Fluxo de validação: botão "Testar Conexão" antes de salvar; feedback de sucesso/erro na tela indicando qual chave funcionou.
- Modelos agrupados por provedor na lista de seleção.

## Decisions, constraints & rationale

- Backend: Supabase (banco + auth) com personas, sessões e conversas; banco verificado como íntegro e fluxo de autenticação OK.
- **Proxy de IA no Supabase (decisão estrutural)**: chamadas às APIs de IA nunca partem direto do navegador — eram bloqueadas por CORS ("Failed to fetch"). Existe agora uma Edge Function no Supabase que faz as chamadas externas; o app e o "Testar Conexão" passam por ela. Proxy restrito a provedores conhecidos.
- Provedor padrão agora é Gemini (era Ollama local, inviável em app web). Configurações salvas antigas apontando para Ollama são migradas automaticamente para Gemini.
- Opção "Ollama (Local)" removida das configurações — nunca funcionaria num app web (o servidor na nuvem não alcança a máquina do usuário). Restam Gemini, Groq, OpenRouter e Personalizado.
- IA via API compatível com OpenAI; provedor configurável (URL base, chave, modelo). Gemini usa endpoint `generativelanguage.googleapis.com/v1beta/openai`.
- Rotação de chaves: várias chaves coladas (uma por linha); troca automática para a próxima em cota esgotada, chave inválida ou 503 (demanda alta do modelo no lado do Google, temporária).
- Catálogo de modelos gratuitos: Gemini (3.8 Flash, 2.5 Flash, 2.5 Flash Lite, 2.0 Flash Lite), Groq (Llama 3.3 70B, 3.1 8B, Gemma 2 9B, Llama 3.2 90B, Mixtral 8x7B), OpenRouter (Llama 3.1, Gemma 2, Mistral 7B, DeepSeek Chat, Qwen 2).
- Chaves de API inseridas via Configurações e armazenadas de forma segura; nunca versioná-las no código.
- Degradação graciosa sem Supabase: app abre sem travar; chat funciona sem login; dados não persistem até reconectar (retoma automaticamente ao reconectar).
- Cota Gemini: ~1.500 msgs/dia por chave; com rotação de ~20 chaves, ~30.000/dia.
- Migração Bolt → Lovable recomendada via GitHub; reconectar o mesmo projeto Supabase e reconfigurar segredos (incluindo os do proxy).

## Open questions & assumptions

- Migração para o Lovable será definitiva ou manterá ambos os ambientes? (afeta recomendações sobre o banco e o proxy)
- Usuário confirmou que o problema "Failed to fetch" foi resolvido? Falta teste real com chave válida pelo usuário.
- Suposição: usuário mantém chaves próprias gratuitas; confirmar se deseja fallback automático entre provedores, não só entre chaves.
- Verificar se segredos das chaves de IA devem migrar para dentro do proxy Supabase (server-side) no futuro, em vez de ficarem no cliente.