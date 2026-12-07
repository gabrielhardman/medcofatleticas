# Medcof · Gestão de Atléticas

App interno para acompanhar stories, reels e reuniões das atléticas parceiras.
React (Vite) + Supabase (banco e login), publicado na Vercel.

## Onde mexer no visual

| Quero mudar…                         | Arquivo                      |
|--------------------------------------|------------------------------|
| Cores, fontes, cantos, espaçamentos  | `src/theme.css` (topo)       |
| Tela de login                        | `src/pages/Login.jsx`        |
| Painel (números, alertas, tabela)    | `src/pages/Painel.jsx`       |
| Agenda e formulário de reuniões      | `src/pages/Reunioes.jsx`     |
| Menu lateral                         | `src/components/Layout.jsx`  |
| Regras de 6/3 meses e rótulos        | `src/lib/regras.js`          |
| Logo                                 | `public/medcof-icon.png`     |
| Notificações (menu e envio)          | `src/components/MenuNotificacoes.jsx`, `supabase/functions/notificacoes` |

Cada alteração enviada ao GitHub (branch `main`) é publicada sozinha pela Vercel em ~1 minuto.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # e preencha com os dados do Supabase
npm run dev
```

## Segurança

- Só usuários criados no Supabase (Authentication > Users) conseguem entrar.
- Deixe **desligado** o cadastro aberto: Authentication > Sign In / Providers > "Allow new users to sign up".
- As tabelas têm Row Level Security: sem login, nada é lido.
- Nunca coloque CSVs ou o arquivo de dados iniciais (`seed*.sql`) no repositório.

## Notificações

- Cada aparelho ativa em Menu › Notificações (no iPhone, só pelo app adicionado à Tela de Início).
- A função `notificacoes` do Supabase roda a cada 5 minutos (pg_cron, tarefa `avisos-reunioes`) e avisa às 12h do dia da reunião e 1h antes.
- O sininho de cada reunião (Reuniões futuras) liga/desliga os avisos dela; já vem ligado.
- As chaves do servidor ficam na tabela `config_privada`, que o site não consegue ler.
