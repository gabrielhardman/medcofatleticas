import { CORES_PILL } from '../lib/regras'

export function Pill({ cor = 'cinza', children }) {
  return <span className="pill" style={CORES_PILL[cor]}>{children}</span>
}

const caminhos = {
  painel: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  reunioes: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  check: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M9 15.5l2 2 4-4" /></>,
  alerta: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></>,
  pessoa: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4.5 4.3-7 8-7s7 2.5 8 7" /></>,
  lua: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  mensagem: <path d="M4 5h16v11H8l-4 4z" />,
  livro: <path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z" />,
  link: <><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></>,
  estrela: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  sair: <path d="M15 4h4v16h-4M10 16l-4-4 4-4M6 12h10" />,
  mais: <path d="M12 5v14M5 12h14" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  fechar: <path d="M6 6l12 12M18 6L6 18" />,
  sino: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
  'sino-off': <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /><path d="M3 3l18 18" /></>,
  cadeado: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
}

export function Icone({ nome, tamanho = 20 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {caminhos[nome]}
    </svg>
  )
}

// Número da atlética num círculo vermelho.
export function Numero({ n, tamanho = 28 }) {
  if (n === null || n === undefined) return null
  return (
    <span aria-label={`Número ${n}`} style={{
      flex: 'none', display: 'inline-grid', placeItems: 'center', width: tamanho, height: tamanho, borderRadius: '50%',
      background: 'var(--vermelho)', color: '#fff', fontSize: Math.round(tamanho * 0.46), fontWeight: 700, lineHeight: 1,
    }}>{n}</span>
  )
}

// Botão redondo verde do WhatsApp que abre o grupo da atlética.
export function BotaoWhats({ url, nome, tamanho = 36, soIcone = false }) {
  if (!url) return <span className="legenda" title="Grupo ainda não cadastrado">—</span>
  const Tag = soIcone ? 'span' : 'a'
  const props = soIcone ? { 'aria-hidden': true } : { href: url, target: '_blank', rel: 'noreferrer', 'aria-label': `Abrir grupo do WhatsApp${nome ? ' de ' + nome : ''}`, title: 'Abrir grupo do WhatsApp' }
  return (
    <Tag {...props}
      style={{ display: 'inline-grid', placeItems: 'center', width: tamanho, height: tamanho, borderRadius: '50%', background: '#1FA855', color: '#fff', flex: 'none' }}>
      <svg width={tamanho * 0.56} height={tamanho * 0.56} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z" />
      </svg>
    </Tag>
  )
}
