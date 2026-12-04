import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATUS, STORIES_COR, TIPOS, reelsDevidos, reelsFaltando, temPendenciaReels, fmtData, fmtDataHora } from '../lib/regras'
import { BotaoWhats, Numero, Pill } from '../components/ui'
import EditarReuniao from '../components/EditarReuniao'
import BlocoNotas from '../components/BlocoNotas'

// Campos editáveis da ficha, na ordem em que aparecem no formulário.
const CAMPOS = [
  { k: 'nome', r: 'Nome' },
  { k: 'faculdade', r: 'Faculdade' },
  { k: 'cidade', r: 'Cidade' },
  { k: 'estado', r: 'Estado (UF)' },
  { k: 'instagram', r: 'Instagram (link)' },
  { k: 'grupo_whatsapp', r: 'Grupo do WhatsApp (link de convite)' },
  { k: 'tipo', r: 'Plano', op: ['', 'Premium', 'Elite'] },
  { k: 'status', r: 'Status', op: ['', 'Concluído', 'Reunião marcada', 'Agendar reunião'] },
  { k: 'proximidade', r: 'Proximidade' },
  { k: 'responsavel', r: 'Responsável' },
  { k: 'telefone', r: 'Telefone' },
  { k: 'inicio_contrato', r: 'Início do contrato', tipo: 'date' },
  { k: 'fim_contrato', r: 'Fim do contrato', tipo: 'date' },
  { k: 'contrato_url', r: 'Link do contrato' },
  { k: 'reels_postados', r: 'Reels postados', tipo: 'number' },
  { k: 'reels_por_ano', r: 'Regra própria de reels (por ano)', tipo: 'number' },
  { k: 'reels_obs', r: 'Obs. sobre reels' },
  { k: 'stories', r: 'Stories', op: ['', '100%', '>50%', '<50%'] },
  { k: 'pendencia_stories', r: 'Pendência de stories' },
  { k: 'integrantes', r: 'Integrantes (um por linha: Nome - Cargo)', longo: true },
  { k: 'entregaveis', r: 'Entregáveis', longo: true },
  { k: 'observacoes', r: 'Observações / última reunião', longo: true },
]

const DIA = 86400000

// "Fulano de Tal - Presidente" ou "Fulano — Presidente" -> { nome, cargo }
function lerIntegrantes(texto) {
  if (!texto) return []
  return texto.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(.*?)\s+[-–—]\s+(.*)$/)
    return m ? { nome: m[1], cargo: m[2] } : { nome: l, cargo: '' }
  })
}

function Info({ r, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span className="legenda" style={{ fontSize: 13 }}>{r}</span>
      <span style={{ fontWeight: 600 }}>{children || '—'}</span>
    </div>
  )
}

export default function Atletica() {
  const { id } = useParams()
  const [a, setA] = useState(null)
  const [reunioes, setReunioes] = useState([])
  const [editando, setEditando] = useState(false)
  const [form, setForm] = useState({})
  const [msg, setMsg] = useState('')
  const [erro, setErro] = useState('')
  const [editId, setEditId] = useState(null)
  const [todasAtleticas, setTodasAtleticas] = useState([])

  async function carregar() {
    const [x, r] = await Promise.all([
      supabase.from('atleticas').select('*').eq('id', id).single(),
      supabase.from('reunioes').select('*').eq('atletica_id', id).order('data', { ascending: false, nullsFirst: true }),
    ])
    if (x.error) setErro(x.error.message)
    setA(x.data)
    setReunioes(r.data ?? [])
  }
  useEffect(() => { carregar() }, [id])
  useEffect(() => { supabase.from('atleticas').select('id,nome').order('nome').then(({ data }) => setTodasAtleticas(data ?? [])) }, [])

  function abrirEdicao() {
    setForm(Object.fromEntries(CAMPOS.map((c) => [c.k, a[c.k] ?? ''])))
    setEditando(true)
    setMsg('')
  }

  async function salvar(e) {
    e.preventDefault()
    const dados = Object.fromEntries(CAMPOS.map((c) => {
      const v = form[c.k]
      if (v === '' || v === undefined) return [c.k, c.k === 'nome' ? a.nome : null]
      return [c.k, c.tipo === 'number' ? Number(v) : v]
    }))
    const { error } = await supabase.from('atleticas').update({ ...dados, atualizado_em: new Date() }).eq('id', id)
    if (error) { setMsg('Não foi possível salvar: ' + error.message); return }
    setEditando(false)
    setMsg('Ficha atualizada.')
    carregar()
  }

  async function excluirReuniao(r) {
    if (!window.confirm(`Excluir esta reunião${r.data ? ' de ' + fmtDataHora(r.data) : ''}? Isso não pode ser desfeito.`)) return
    await supabase.from('reunioes').delete().eq('id', r.id)
    carregar()
  }

  async function mudarStatusReuniao(rid, status) {
    await supabase.from('reunioes').update({ status }).eq('id', rid)
    carregar()
  }

  if (erro) return <p className="erro">Não encontrei essa atlética: {erro}</p>
  if (!a) return <p className="legenda">Carregando…</p>

  const diasFim = a.fim_contrato ? Math.ceil((new Date(a.fim_contrato + 'T12:00:00') - new Date()) / DIA) : null
  const devidos = reelsDevidos(a)
  const pctReels = devidos ? Math.min(100, Math.round(((a.reels_postados ?? 0) / devidos) * 100)) : null
  const tel = a.telefone?.replace(/\D/g, '')

  return (
    <>
      <Link to="/" style={{ fontWeight: 700, fontSize: 14 }}>← Voltar ao painel</Link>

      <header className="topo">
        <div>
          <p className="legenda">{[a.faculdade, a.cidade && `${a.cidade}/${a.estado}`].filter(Boolean).join(' · ')}</p>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Numero n={a.numero} tamanho={40} />{a.nome}</h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {a.tipo && <Pill cor={a.tipo === 'Elite' ? 'roxo' : 'azul'}>{a.tipo}</Pill>}
            {a.status && <span className="pill" style={STATUS[a.status]}>{a.status}</span>}
            {a.proximidade && <Pill>Proximidade: {a.proximidade}</Pill>}
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {a.grupo_whatsapp && (
            <a className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }} href={a.grupo_whatsapp} target="_blank" rel="noreferrer">
              <BotaoWhats url={a.grupo_whatsapp} tamanho={26} soIcone />Grupo do WhatsApp
            </a>
          )}
          {a.instagram && <a className="chip" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }} href={a.instagram} target="_blank" rel="noreferrer">Instagram</a>}
          {!editando && <button className="btn" onClick={abrirEdicao}>Editar ficha</button>}
        </div>
      </header>

      {msg && <p className="legenda" role="status">{msg}</p>}

      {!editando && <BlocoNotas atletica={a} onSalvo={(v) => setA({ ...a, notas: v })} />}

      {editando ? (
        <form className="cartao" onSubmit={salvar}>
          <h2>Editar ficha</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
            {CAMPOS.map((c) => (
              <div className="campo" key={c.k} style={c.longo ? { gridColumn: '1 / -1' } : undefined}>
                <label htmlFor={'f-' + c.k}>{c.r}</label>
                {c.op ? (
                  <select id={'f-' + c.k} value={form[c.k]} onChange={(e) => setForm({ ...form, [c.k]: e.target.value })}>
                    {c.op.map((o) => <option key={o} value={o}>{o || '—'}</option>)}
                  </select>
                ) : c.longo ? (
                  <textarea id={'f-' + c.k} rows="5" value={form[c.k]} onChange={(e) => setForm({ ...form, [c.k]: e.target.value })} />
                ) : (
                  <input id={'f-' + c.k} type={c.tipo || 'text'} value={form[c.k]} onChange={(e) => setForm({ ...form, [c.k]: e.target.value })} />
                )}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn">Salvar</button>
            <button type="button" className="chip" onClick={() => setEditando(false)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <>
          <div className="linha">
            <section className="cartao">
              <h2>Contrato</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
                <Info r="Início">{fmtData(a.inicio_contrato)}</Info>
                <Info r="Fim">{fmtData(a.fim_contrato)}</Info>
                <Info r="Faltam">
                  {diasFim === null ? null : diasFim < 0 ? 'Contrato encerrado' : `${diasFim} dias`}
                </Info>
                <Info r="Contrato">{a.contrato_url && <a href={a.contrato_url} target="_blank" rel="noreferrer">Abrir PDF</a>}</Info>
              </div>
            </section>

            <section className="cartao">
              <h2>Entregas</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600 }}>Reels</span>
                  <span>{devidos !== null ? `${a.reels_postados ?? 0}/${devidos}` : '—'}{a.reels_obs ? ` · ${a.reels_obs}` : ''}</span>
                </div>
                {pctReels !== null && (
                  <div style={{ height: 10, borderRadius: 999, background: 'var(--fundo)' }} role="img" aria-label={`${pctReels}% dos reels`}>
                    <div style={{ width: pctReels + '%', height: '100%', borderRadius: 999, background: temPendenciaReels(a) ? 'var(--vermelho)' : 'var(--grafite)' }} />
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>Stories</span>
                <Pill cor={STORIES_COR[a.stories] || 'cinza'}>{a.stories || 'Sem dado'}</Pill>
              </div>
              {a.reels_por_ano && (
                <div className="aviso amarelo"><span className="ponto" />
                  <div><strong>Regra diferente: {a.reels_por_ano} reels por ano</strong>
                    <span className="legenda">O padrão é 1 reels por mês; esta atlética tem contrato próprio.</span></div>
                </div>
              )}
              {(temPendenciaReels(a) || a.pendencia_stories) && (
                <div className="aviso"><span className="ponto" />
                  <div>{temPendenciaReels(a) && <strong>Pendência de reels: faltam {reelsFaltando(a)}</strong>}{a.pendencia_stories && <strong>{a.pendencia_stories}</strong>}</div>
                </div>
              )}
            </section>

            <section className="cartao">
              <h2>Contato</h2>
              <Info r="Responsável">{a.responsavel}</Info>
              <Info r="Telefone">
                {a.telefone && <>{a.telefone}{tel && <> · <a href={`https://wa.me/55${tel}`} target="_blank" rel="noreferrer">WhatsApp</a></>}</>}
              </Info>
            </section>
          </div>

          <section className="cartao">
            <div className="topo">
              <h2>Integrantes</h2>
              <span className="legenda">{lerIntegrantes(a.integrantes).length} pessoa(s)</span>
            </div>
            {lerIntegrantes(a.integrantes).length === 0 ? (
              <p className="legenda">Nenhum integrante cadastrado. Use "Editar ficha" para adicionar.</p>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
                {lerIntegrantes(a.integrantes).map((p, i) => (
                  <li key={i} style={{ background: 'var(--fundo)', borderRadius: 12, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <strong style={{ fontSize: 15 }}>{p.nome}</strong>
                    {p.cargo && <span className="legenda" style={{ fontSize: 13 }}>{p.cargo}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="linha">
            <section className="cartao">
              <h2>Entregáveis do contrato</h2>
              <p style={{ margin: 0, whiteSpace: 'pre-line', lineHeight: 1.6 }}>{a.entregaveis || '—'}</p>
            </section>
            <section className="cartao">
              <h2>Observações</h2>
              <p style={{ margin: 0, whiteSpace: 'pre-line', lineHeight: 1.6 }}>{a.observacoes || '—'}</p>
            </section>
          </div>
        </>
      )}

      <section className="cartao" style={{ gap: 4 }}>
        <div className="topo" style={{ marginBottom: 8 }}>
          <h2>Reuniões</h2>
          <Link className="btn" to={`/reunioes?atletica=${a.id}`}>Agendar reunião</Link>
        </div>
        {reunioes.length === 0 && <p className="legenda">Nenhuma reunião registrada.</p>}
        {reunioes.map((r) => (
          <div className="item" key={r.id}>
            <div className={'data' + (r.status === 'agendada' ? ' marcada' : '')}>{r.data ? fmtDataHora(r.data) : 'Sem data'}</div>
            <div style={{ flex: '1 1 220px' }}>
              <strong>{TIPOS[r.tipo]?.rotulo}</strong>
              {r.pauta && <p className="legenda">{r.pauta}</p>}
            </div>
            <Pill cor={r.status === 'realizada' ? 'verde' : r.status === 'cancelada' ? 'cinza' : 'azul'}>
              {r.status === 'agendada' ? 'Agendada' : r.status === 'realizada' ? 'Realizada' : 'Desagendada'}
            </Pill>
            {r.status === 'agendada' && (
              <>
                <button className="chip" onClick={() => mudarStatusReuniao(r.id, 'realizada')}>Marcar realizada</button>
                <button className="chip" onClick={() => mudarStatusReuniao(r.id, 'cancelada')}>Desagendar</button>
              </>
            )}
            {r.status === 'realizada' && <button className="chip" onClick={() => mudarStatusReuniao(r.id, 'agendada')}>Não realizada</button>}
            {r.status === 'cancelada' && <button className="chip" onClick={() => mudarStatusReuniao(r.id, 'agendada')}>Reagendar</button>}
            <button className="chip" onClick={() => setEditId(editId === r.id ? null : r.id)}>Editar</button>
            <button className="chip" style={{ color: 'var(--vermelho-escuro)' }} onClick={() => excluirReuniao(r)}>Excluir</button>
            {editId === r.id && (
              <EditarReuniao reuniao={r} atleticas={todasAtleticas} onPronto={(ok) => { setEditId(null); if (ok) carregar() }} />
            )}
          </div>
        ))}
      </section>
    </>
  )
}
