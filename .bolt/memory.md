# Project memory

## Product intent & audience

- App usa Supabase como banco de dados, com personas, sessões, conversas e autenticação de usuários (aparenta ser um app de chat/interação com IA).
- Usuário considera migrar o projeto do Bolt para o Lovable; ainda é incerto se a migração será definitiva ou se usará ambas as ferramentas.

## Brand personality & voice

- Comunicação em português com o usuário; tom explicativo, passo a passo e acolhedor.

## Visual design & UX direction

- Stack inferida: Vite + React, JSX, Tailwind CSS, hooks React, ícones lucide-react, alias `@/` para `src/`.
- Projeto usa Supabase (banco + auth) e possivelmente uma API de IA via chave externa.

## Decisions, constraints & rationale

- Migração recomendada via GitHub (conectar repo no Bolt, importar no Lovable); download de arquivos serve apenas como backup.
- Dados e logins ficam no Supabase criado pelo Bolt — não viajam com o código; no Lovable, reconectar o **mesmo projeto Supabase** para preservar tabelas e contas.
- Chaves de API/segredos não são exportadas com o código; precisam ser reconfiguradas no Lovable.
- Após migração, pode ser necessário autorizar o novo endereço do app no Supabase (redirect de auth).
- Manter o projeto original no Bolt intacto até validar o app no Lovable (login, sessões, mensagens).

## Open questions & assumptions

- A migração para o Lovable será definitiva ou o usuário manterá os dois ambientes? (afeta a recomendação sobre o banco de dados)
- Suposição: o app depende de uma chave de API de IA externa — confirmar qual serviço.