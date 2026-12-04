import { useState } from 'react'

// Links importantes. Para adicionar um novo, copie um bloco { ... } e troque os textos.
const LINKS = [
  {
    titulo: 'Solicitação de brindes – atléticas',
    descricao: 'Formulário que a atlética preenche para pedir brindes (assinatura de contrato ou evento). Este é o link para mandar no grupo.',
    url: 'https://forms.gle/MTevmVrtxKSM9xGN7',
    tipo: 'Formulário',
  },
  {
    titulo: 'Solicitação de brindes de eventos',
    descricao: 'Formulário de pedidos de brindes para eventos.',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSdruJafZnpLzcVQQLFzsRK_c-pFO1b8_euGyuRDwCvTzVGypg/viewform',
    tipo: 'Formulário',
  },
  {
    titulo: 'Respostas da solicitação de brindes',
    descricao: 'Planilha com todos os pedidos de brindes, status de envio para a logística e código de rastreio. Uso interno.',
    url: 'https://docs.google.com/spreadsheets/d/1dfDYc9HWR6LI-EcWQTRu5aYBiS9k89NEadvD0LMTeho/edit?resourcekey=&gid=1432409456#gid=1432409456',
    tipo: 'Planilha',
    interno: true,
  },
]

function CartaoLink({ l }) {
  const [ok, setOk] = useState(false)
  async function copiar() {
    try { await navigator.clipboard.writeText(l.url); setOk(true); setTimeout(() => setOk(false), 1800) } catch { /* sem permissão */ }
  }
  return (
    <article className="cartao" style={{ gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <span className="pill" style={{ background: 'var(--azul-fundo)', color: 'var(--azul-texto)' }}>{l.tipo}</span>
        {l.interno && <span className="pill" style={{ background: 'var(--vermelho-claro)', color: 'var(--vermelho-escuro)' }}>Uso interno – não enviar</span>}
      </div>
      <h2 style={{ fontSize: 19 }}>{l.titulo}</h2>
      <p className="legenda" style={{ fontSize: 14, lineHeight: 1.5 }}>{l.descricao}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
        <a className="btn" href={l.url} target="_blank" rel="noreferrer">Abrir ↗</a>
        <button className="chip" onClick={copiar}>{ok ? 'Link copiado ✓' : 'Copiar link'}</button>
      </div>
    </article>
  )
}

export default function Links() {
  return (
    <>
      <header className="topo">
        <div>
          <h1>Links importantes</h1>
          <p className="legenda">Formulários e planilhas do dia a dia.</p>
        </div>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
        {LINKS.map((l) => <CartaoLink key={l.url} l={l} />)}
      </div>
    </>
  )
}
