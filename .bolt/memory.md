# Project memory

## Product intent & audience

- App de roleplay/chat interativo com IA, em português, com suporte a múltiplos provedores de IA.
- Estrutura: menu lateral com Configurações (aba IA), Início/Cenários, criação de roleplays com cenários e personas.
- Fluxo de jogo: escolher cenário → escolher/criar persona → "Iniciar Jogo" → chat.
- Usuário opera em escala alta com múltiplas chaves gratuitas de IA (possui ~20 chaves Gemini).

## Brand personality & voice

- Comunicação em português; tom explicativo, passo a passo e acolhedor.
- Mensagens de erro devem ser claras e em português simples, explicando a causa (cota, chave inválida, modelo sobrecarregado).

## Visual design & UX direction

- Tela de configuração de IA: seletor de provedor em formato de cartões; instruções contextuais aparecem ao selecionar um provedor.
- Campo de chave de API é uma área de texto multilinha (uma chave por linha); quando oculto (pontinhos), abre para edição ao clicar.
- Fluxo de validação: botão "Testar Conexão" antes de salvar; feedback de sucesso/erro na tela, indicando qual chave funcionou.
- Modelos agrupados por provedor (Gemini, Groq, OpenRouter) na lista de seleção.

## Decisions, constraints & rationale

- Backend: Supabase (banco + auth) com personas, sessões e conversas. Variáveis de ambiente do Supabase ausentes no ambiente atual.
- IA via API compatível com OpenAI; provedor configurável (URL base, chave, modelo). Gemini usa endpoint `generativelanguage.googleapis.com/v1beta/openai`.
- Rotação de chaves implementada: usuário cola várias chaves (uma por linha); o app troca automaticamente para a próxima chave em caso de cota esgotada, chave inválida ou modelo sobrecarregado (503).
- Erro 503 = demanda alta do modelo no lado do Google (temporário); a rotação de chaves já mitiga tentando a próxima.
- Catálogo de modelos gratuitos expandido: Gemini (3.8 Flash, 2.5 Flash, 2.5 Flash Lite, 2.0 Flash Lite), Groq (Llama 3.3 70B, Llama 3.1 8B, Gemma 2 9B, Llama 3.2 90B, Mixtral 8x7B), OpenRouter (Llama 3.1, Gemma 2, Mistral 7B, DeepSeek Chat, Qwen 2).
- Chaves de API inseridas via Configurações e armazenadas de forma segura; nunca versioná-las no código.
- Degradação graciosa sem Supabase: app abre sem travar, chat com IA funciona direto sem login; cenários, personas e sessões não persistem até o banco ser reconectado (volta automaticamente ao reconectar).
- Cota do Gemini: ~1.500 mensagens/dia por chave; com rotação de 20 chaves, ~30.000/dia.
- Migração Bolt → Lovable recomendada via GitHub; reconectar o mesmo projeto Supabase e reconfigurar segredos.

## Open questions & assumptions

- Migração para o Lovable será definitiva ou manterá ambos os ambientes? (afeta recomendações sobre o banco)
- Supabase será reconectado? Enquanto não, persistência fica desabilitada.
- Suposição: usuário mantém chaves próprias gratuitas (Gemini e possivelmente Groq/OpenRouter); confirmar se deseja fallback automático entre provedores, não só entre chaves.