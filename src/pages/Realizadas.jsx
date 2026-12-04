import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useDados } from '../lib/useDados'
import { TIPOS, fmtDataHora, fmtMes } from '../lib/regras'
import { Pill } from '../components/ui'
import EditarReuniao from '../components/EditarReuniao'

const ABAS = ['todas', 'apresentacao', 'a_pedido', '6_meses', '3_meses', 'troca_gestao']

export default function Realizadas() {
  const { atleticas, reunioes, carregando, erro, recarregar } = useDados()
  const [aba, setAba] = useState('todas')
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState(null) // id da reunião cujo resumo está sendo editado
  const [texto, setTexto] = useState('')
  const [editId, setEditId] = useState(null) // edição completa

  const porId = Object.fromEntries(atleticas.map((a) => [a.id, a]))

  const todasRealizadas = reunioes.filter((r) => r.status === 'realizada')
  const porTipo = ABAS.slice(1)
    .map((t) => ({ t, n: todasRealizadas.filter((r) => r.tipo === t).length }))
    .filter((x) => x.n > 0)
  const agora = new Date()
  const noMes = todasRealizadas.filter((r) => {
    const d = r.data && new Date(r.data)
    return d && d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear()
  }).length

  const realizadas = todasRealizadas
    .filter((r) => aba === 'todas' || r.tipo === aba)
    .filter((r) => !busca || porId[r.atletica_id]?.nome.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => new Date(b.data ?? 0) - new Date(a.data ?? 0))

  const meses = useMemo(() => {
    const g = {}
    for (const r of realizadas) (g[r.data ? fmtMes(r.data) : 'Sem data'] ??= []).push(r)
    return Object.entries(g)
  }, [realizadas])

  async function excluir(r) {
    const nome = porId[r.atletica_id]?.nome ?? 'esta atlética'
    if (!window.confirm(`Excluir a reunião de ${nome}${r.data ? ' em ' + fmtDataHora(r.data) : ''}? Isso não pode ser desfeito.`)) return
    await supabase.from('reunioes').delete().eq('id', r.id)
    recarregar()
  }

  async function voltarNaoRealizada(r) {
    if (!window.confirm('Voltar esta reunião para "não realizada"? Ela passa para Reuniões futuras.')) return
    await supabase.from('reunioes').update({ status: 'agendada' }).eq('id', r.id)
    recarregar()
  }

  async function marcarNotion(id, valor) {
    await supabase.from('reunioes').update({ publicado_notion: valor }).eq('id', id)
    recarregar()
  }

  async function salvarResumo(id) {
    await supabase.from('reunioes').update({ pauta: texto || null }).eq('id', id)
    setEditando(null)
    recarregar()
  }

  if (carregando) return <p className="legenda">Carregando…</p>

  return (
    <>
      <header className="topo">
        <div>
          <h1>Reuniões realizadas</h1>
          <p className="legenda">Mostrando {realizadas.length} · da mais recente para a mais antiga</p>
        </div>
        <div>
          <label htmlFor="busca-r" className="sr-only">Buscar atlética</label>
          <input id="busca-r" type="search" placeholder="Buscar atlética…" value={busca} onChange={(e) => setBusca(e.target.value)}
            style={{ minHeight: 44, width: 240, border: '1px solid var(--borda-campo)', borderRadius: 12, padding: '0 14px' }} />
        </div>
      </header>

      <section className="kpis" aria-label="Resumo das reuniões">
        <div className="kpi">
          <span className="legenda">Total de reuniões realizadas</span>
          <strong>{todasRealizadas.length}</strong>
          <span className="legenda">{noMes} neste mês · {todasRealizadas.filter((r) => !r.publicado_notion).length} sem publicar no Notion</span>
        </div>
        {porTipo.map(({ t, n }) => (
          <div className="kpi" key={t}>
            <span className="legenda">{TIPOS[t].rotulo}</span>
            <strong>{n}</strong>
          </div>
        ))}
      </section>

      <div role="group" aria-label="Tipo de reunião" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {ABAS.map((t) => (
          <button key={t} className="chip" aria-pressed={aba === t} onClick={() => setAba(t)}>
            {t === 'todas' ? 'Todas' : TIPOS[t].rotulo}
          </button>
        ))}
      </div>

      {erro && <p className="erro">Erro ao carregar dados: {erro}</p>}
      {meses.length === 0 && <div className="cartao"><p className="legenda">Nenhuma reunião realizada com esse filtro.</p></div>}

      {meses.map(([mes, itens]) => (
        <section className="cartao" key={mes} style={{ gap: 4 }}>
          <h2 style={{ marginBottom: 8 }}>{mes}</h2>
          {itens.map((r) => (
            <article key={r.id} style={{ borderTop: '1px solid var(--linha)', padding: '16px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                <div className="data">{r.data ? fmtDataHora(r.data) : 'Sem data'}</div>
                <Link to={`/atletica/${r.atletica_id}`} style={{ fontWeight: 700, fontSize: 16, flex: '1 1 200px' }}>
                  {porId[r.atletica_id]?.nome}
                </Link>
                <Pill cor={TIPOS[r.tipo]?.cor}>{TIPOS[r.tipo]?.rotulo}</Pill>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '0 12px', borderRadius: 999, cursor: 'pointer', fontSize: 14, fontWeight: 700,
                  background: r.publicado_notion ? 'var(--verde-fundo)' : 'var(--aviso-amarelo)', color: r.publicado_notion ? 'var(--verde-texto)' : 'var(--amarelo-texto)' }}>
                  <input type="checkbox" checked={!!r.publicado_notion} onChange={(e) => marcarNotion(r.id, e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: '#1B6431' }} />
                  Publicou no Notion?
                </label>
              </div>
              {editando === r.id ? (
                <div className="campo">
                  <label htmlFor={'res-' + r.id}>Resumo da reunião</label>
                  <textarea id={'res-' + r.id} rows="5" value={texto} onChange={(e) => setTexto(e.target.value)} />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn" onClick={() => salvarResumo(r.id)}>Salvar</button>
                    <button className="chip" onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' }}>
                  <p style={{ margin: 0, flex: '1 1 400px', lineHeight: 1.6, whiteSpace: 'pre-line', color: r.pauta ? 'inherit' : 'var(--texto-suave)' }}>
                    {r.pauta || 'Sem resumo.'}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button className="chip" onClick={() => { setEditando(r.id); setTexto(r.pauta ?? '') }}>
                      {r.pauta ? 'Editar resumo' : 'Adicionar resumo'}
                    </button>
                    <button className="chip" onClick={() => setEditId(editId === r.id ? null : r.id)}>Editar tudo</button>
                    <button className="chip" onClick={() => voltarNaoRealizada(r)}>Não realizada</button>
                    <button className="chip" style={{ color: 'var(--vermelho-escuro)' }} onClick={() => excluir(r)}>Excluir</button>
                  </div>
                </div>
              )}
              {editId === r.id && (
                <EditarReuniao reuniao={r} atleticas={atleticas} onPronto={(ok) => { setEditId(null); if (ok) recarregar() }} />
              )}
            </article>
          ))}
        </section>
      ))}
    </>
  )
}
