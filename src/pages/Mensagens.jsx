import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

// Ordem das caixinhas; categorias novas entram no fim, em ordem alfabética.
const ORDEM_CATEGORIAS = [
  'Check-in de reels (atléticas sem postar)', 'Reels', 'Aprovação de conteúdo',
  'Aprovação de vídeo – aguardando segundo olhar', 'Aprovação de vídeo – liberado para postar', 'Aprovação de vídeo – pedir ajuste',
  'Descrição do grupo', 'Cupons e descontos', 'Brindes', 'Logos',
]
const CHAVE_NOME = 'medcof-segundo-olhar'

// Mostra *negrito* do WhatsApp em negrito na prévia (o texto copiado continua com os asteriscos).
function Previa({ texto }) {
  const partes = texto.split(/(\*[^*\n]+\*)/g)
  return (
    <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.55, fontSize: 14, wordBreak: 'break-word' }}>
      {partes.map((p, i) => (p.startsWith('*') && p.endsWith('*') && p.length > 2 ? <strong key={i}>{p.slice(1, -1)}</strong> : p))}
    </p>
  )
}

const vazio = { categoria: '', titulo: '', texto: '' }

export default function Mensagens({ usuario }) {
  const [msgs, setMsgs] = useState([])
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [copiado, setCopiado] = useState(null)
  const [form, setForm] = useState(null) // null = fechado; {id?} = editando/criando
  const [segundoOlhar, setSegundoOlhar] = useState(() => { try { return localStorage.getItem(CHAVE_NOME) || '' } catch { return '' } })

  async function carregar() {
    const { data, error } = await supabase.from('mensagens').select('*').order('ordem').order('id')
    if (error) setErro(error.message)
    setMsgs(data ?? [])
  }
  useEffect(() => { carregar() }, [])
  useEffect(() => { try { localStorage.setItem(CHAVE_NOME, segundoOlhar) } catch { /* ok */ } }, [segundoOlhar])

  const comNome = (t) => t.replaceAll('{nome}', segundoOlhar.replace(/^@/, '') || '{nome}')

  const categorias = useMemo(() => {
    const filtradas = msgs.filter((m) => !busca || (m.titulo + m.texto + m.categoria).toLowerCase().includes(busca.toLowerCase()))
    const g = {}
    for (const m of filtradas) (g[m.categoria] ??= []).push(m)
    const pos = (c) => { const i = ORDEM_CATEGORIAS.indexOf(c); return i === -1 ? 999 : i }
    return Object.entries(g).sort(([a], [b]) => pos(a) - pos(b) || a.localeCompare(b))
  }, [msgs, busca])

  const todasCategorias = [...new Set([...ORDEM_CATEGORIAS, ...msgs.map((m) => m.categoria)])]

  async function copiar(m) {
    try {
      await navigator.clipboard.writeText(comNome(m.texto))
      setCopiado(m.id)
      setTimeout(() => setCopiado(null), 1800)
    } catch {
      setErro('Não consegui copiar automaticamente. Selecione o texto e copie com Cmd + C.')
    }
  }

  async function salvar(e) {
    e.preventDefault()
    const dados = { categoria: form.categoria.trim(), titulo: form.titulo.trim(), texto: form.texto }
    if (!dados.categoria || !dados.titulo || !dados.texto.trim()) return
    const q = form.id
      ? supabase.from('mensagens').update(dados).eq('id', form.id)
      : supabase.from('mensagens').insert({ ...dados, ordem: 999 })
    const { error } = await q
    if (error) { setErro(error.message); return }
    setForm(null)
    carregar()
  }

  async function excluir(m) {
    if (!window.confirm(`Excluir a mensagem "${m.titulo}"?`)) return
    await supabase.from('mensagens').delete().eq('id', m.id)
    carregar()
  }

  const temNome = msgs.some((m) => m.texto.includes('{nome}'))

  return (
    <>
      <header className="topo">
        <div>
          <h1>Mensagens prontas</h1>
          <p className="legenda">Clique em Copiar e cole no grupo do WhatsApp. Os *asteriscos* viram negrito lá.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <label htmlFor="busca-m" className="sr-only">Buscar mensagem</label>
          <input id="busca-m" type="search" placeholder="Buscar mensagem…" value={busca} onChange={(e) => setBusca(e.target.value)}
            style={{ minHeight: 44, width: 220, border: '1px solid var(--borda-campo)', borderRadius: 12, padding: '0 14px' }} />
          <button className="btn" onClick={() => setForm({ ...vazio })}>+ Nova mensagem</button>
        </div>
      </header>

      {temNome && (
        <div className="cartao" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '16px 24px' }}>
          <label htmlFor="segundo-olhar" style={{ fontWeight: 700 }}>Quem dá o segundo olhar?</label>
          <input id="segundo-olhar" value={segundoOlhar} onChange={(e) => setSegundoOlhar(e.target.value)} placeholder="@nome da pessoa"
            style={{ minHeight: 44, flex: '1 1 220px', maxWidth: 320, border: '1px solid var(--borda-campo)', borderRadius: 12, padding: '0 14px', background: 'var(--cartao)' }} />
          <span className="legenda" style={{ fontSize: 13 }}>Entra no lugar de {'{nome}'} nas mensagens de aprovação.</span>
        </div>
      )}

      {erro && <p className="erro">{erro}</p>}

      {form && (
        <form className="cartao" onSubmit={salvar}>
          <h2>{form.id ? 'Editar mensagem' : 'Nova mensagem'}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
            <div className="campo">
              <label htmlFor="m-cat">Tema (caixinha)</label>
              <input id="m-cat" list="m-cats" required value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} placeholder="Escolha ou escreva um tema novo" />
              <datalist id="m-cats">{todasCategorias.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
            <div className="campo">
              <label htmlFor="m-tit">Título</label>
              <input id="m-tit" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ex.: Variação 7" />
            </div>
          </div>
          <div className="campo">
            <label htmlFor="m-txt">Texto (use *asteriscos* para negrito e {'{nome}'} para o segundo olhar)</label>
            <textarea id="m-txt" rows="10" required value={form.texto} onChange={(e) => setForm({ ...form, texto: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn">Salvar</button>
            <button type="button" className="chip" onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      )}

      {categorias.map(([cat, itens]) => (
        <section className="cartao" key={cat}>
          <div className="topo">
            <h2>{cat}</h2>
            <span className="legenda">{itens.length > 1 ? `${itens.length} variações` : ''}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: itens.length > 1 ? 'repeat(auto-fill, minmax(300px, 1fr))' : '1fr', gap: 12 }}>
            {itens.map((m) => (
              <article key={m.id} style={{ background: 'var(--fundo)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {itens.length > 1 && <strong style={{ fontSize: 13, color: 'var(--texto-suave)' }}>{m.titulo}</strong>}
                <Previa texto={comNome(m.texto)} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
                  <button className="btn" style={{ minHeight: 40 }} onClick={() => copiar(m)}>{copiado === m.id ? 'Copiado ✓' : 'Copiar'}</button>
                  {m.dono === usuario?.id && (
                    <>
                      <button className="chip" onClick={() => setForm({ id: m.id, categoria: m.categoria, titulo: m.titulo, texto: m.texto })}>Editar</button>
                      <button className="chip" style={{ color: 'var(--vermelho-escuro)' }} onClick={() => excluir(m)}>Excluir</button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
