# Project memory

## Product intent & audience

- App de roleplay/chat interativo com IA, em português, com suporte a múltiplos provedores de IA.
- Estrutura: menu lateral com Configurações (aba IA), Início/Cenários, criação de roleplays com cenários e personas.
- Configurações de IA permitem escolher provedor (incluindo opção Personalizado) e salvar credenciais por usuário.
- Suporte a Google Gemini como provedor nativo (opção "Google Gemini (Grátis)") com URL base e modelo pré-preenchidos; usuário fornece a própria chave.

## Brand personality & voice

- Comunicação em português com o usuário; tom explicativo, passo a passo e acolhedor.

## Visual design & UX direction

- Tela de configuração de IA: seletor de provedor em formato de cartões; instruções contextuais aparecem automaticamente ao selecionar Gemini (guia para criar chave no Google AI Studio).
- Fluxo de validação padrão: botão "Testar Conexão" antes de salvar; feedback de sucesso/erro na tela.
- Fluxo de jogo: escolher cenário → escolher/criar persona → "Iniciar Jogo" → chat.

## Decisions, constraints & rationale

- Backend: Supabase (banco + auth) com personas, sessões e conversas.
- IA: integração via API compatível com OpenAI; provedor configurável pelo usuário (URL base, chave, modelo). Gemini usa endpoint `generativelanguage.googleapis.com/v1beta/openai` com modelo `gemini-2.0-flash`.
- Chaves de API do usuário são inseridas via Configurações e armazenadas de forma segura; nunca versioná-las no código.
- Migração Bolt → Lovable recomendada via GitHub; reconectar o mesmo projeto Supabase e reconfigurar segredos; manter projeto original no Bolt até validar login, sessões e mensagens no novo ambiente.
- Cota do Gemini: ~1.500 mensagens/dia por chave; usuário pode trocar a chave em Configurações quando atingir o limite.

## Open questions & assumptions

- Migração para o Lovable será definitiva ou manterá ambos os ambientes? (afeta recomendações sobre o banco)
- Suposição: usuário já possui ou criará chaves Gemini próprias; confirmar se deseja fallback para outros provedores.