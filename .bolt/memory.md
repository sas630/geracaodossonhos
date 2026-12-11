# Project memory

## Product intent & audience

- App de roleplay/chat interativo com IA, em português, com suporte a múltiplos provedores de IA.
- Estrutura: menu lateral com Configurações (aba IA), Início/Cenários, criação de roleplays com cenários e personas.
- Configurações de IA permitem escolher provedor (incluindo opção Personalizado) e salvar credenciais por usuário.
- Suporte nativo ao Google Gemini (opção "Google Gemini (Grátis)") com URL base e modelo pré-preenchidos; usuário fornece a própria chave.

## Brand personality & voice

- Comunicação em português; tom explicativo, passo a passo e acolhedor.

## Visual design & UX direction

- Tela de configuração de IA: seletor de provedor em formato de cartões; instruções contextuais aparecem ao selecionar Gemini (guia para criar chave no Google AI Studio).
- Fluxo de validação: botão "Testar Conexão" antes de salvar; feedback de sucesso/erro na tela.
- Fluxo de jogo: escolher cenário → escolher/criar persona → "Iniciar Jogo" → chat.

## Decisions, constraints & rationale

- Backend: Supabase (banco + auth) com personas, sessões e conversas. Variáveis de ambiente do Supabase ausentes no ambiente atual → supabaseUrl obrigatório não configurado.
- IA via API compatível com OpenAI; provedor configurável (URL base, chave, modelo). Gemini usa endpoint `generativelanguage.googleapis.com/v1beta/openai`.
- Modelo Gemini atualizado para `gemini-3.8-flash` (o `gemini-2.0-flash` foi descontinuado — erro HTTP 404 do Google). Atualizado tanto no provedor nativo quanto na lista de modelos das Configurações; configurações salvas no navegador podem precisar ser re-salvas pelo usuário.
- Chaves de API do usuário inseridas via Configurações e armazenadas de forma segura; nunca versioná-las no código.
- Degradação graciosa sem Supabase: app abre sem travar, chat com Gemini funciona direto sem login; cenários, personas e sessões não persistem entre recarregamentos até o banco ser reconectado. Ao reconectar, o app volta a usar o banco automaticamente.
- Cota do Gemini: ~1.500 mensagens/dia por chave; usuário pode trocar a chave em Configurações quando atingir o limite.
- Migração Bolt → Lovable recomendada via GitHub; reconectar o mesmo projeto Supabase e reconfigurar segredos.

## Open questions & assumptions

- Migração para o Lovable será definitiva ou manterá ambos os ambientes? (afeta recomendações sobre o banco)
- Supabase será reconectado? Enquanto não, persistência fica desabilitada.
- Suposição: usuário possui/cria chaves Gemini próprias; confirmar se deseja fallback para outros provedores.