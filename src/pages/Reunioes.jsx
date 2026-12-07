import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useDados } from '../lib/useDados'
import { TIPOS, fmtData, fmtDataHora, fmtMes, sugestoes } from '../lib/regras'
import { Icone, Pill } from '../components/ui'
import EditarReuniao from '../components/EditarReuniao'

const ABAS = ['todas', 'apresentacao', '6_meses', '3_meses', 'a_pedido', 'troca_gestao']

// modo 'futuras': só reuniões já marcadas. modo 'sugeridas': sugestões do app (inclusive as com data prevista já passada).
export default function Reunioes({ modo = 'futuras' }) {
  const { atleticas, reunioes, carregando, erro, recarregar } = useDados()
  const [aba, setAba] = useState('todas')
  const [form, setForm] = useState({ atletica_id: '', tipo: '6_meses', data: '', hora: '19:00', pauta: '' })
  const [salvando, setSalvando] = useState(false)
  const [msg, setMsg] = useState('')
  const [params] = useSearchParams()
  const [editId, setEditId] = useState(null)

  // Vindo da ficha de uma atlética (?atletica=ID), já deixa ela escolhida no formulário.
  useEffect(() => {
    const id = params.get('atletica')
    if (id) { setForm((f) => ({ ...f, atletica_id: id, tipo: 'a_pedido' })); setTimeout(() => document.getElementById('nova')?.scrollIntoView(), 50) }
  }, [params])

  const porId = Object.fromEntries(atleticas.map((a) => [a.id, a]))
  const hoje = new Date()

  const meses = useMemo(() => {
    const lista = modo === 'futuras'
      ? reunioes
          .filter((r) => r.status === 'agendada')
          .map((r) => ({ ...r, quando: r.data ? new Date(r.data) : new Date(0), atletica: porId[r.atletica_id] }))
      : sugestoes(atleticas, reunioes).map((s) => ({ ...s, quando: s.alvo }))
    const filtrada = lista
      .filter((x) => aba === 'todas' || x.tipo === aba)
      .sort((a, b) => a.quando - b.quando)
    const grupos = {}
    const inicioHoje = new Date(); inicioHoje.setHours(0, 0, 0, 0)
    for (const x of filtrada) {
      let g = fmtMes(x.quando)
      if (x.atrasada) g = 'Data prevista já passou'
      else if (modo === 'futuras' && !x.data) g = 'Sem data'
      else if (modo === 'futuras' && x.quando < inicioHoje) g = 'Já passaram – marcar como realizada?'
      ;(grupos[g] ??= []).push(x)
    }
    return Object.entries(grupos)
  }, [atleticas, reunioes, aba, modo])

  function preencher(x) {
    setForm((f) => ({ ...f, atletica_id: String(x.atletica_id), tipo: x.tipo }))
    document.getElementById('nova')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    const data = form.data ? new Date(`${form.data}T${form.hora || '00:00'}`) : null
    const { error } = await supabase.from('reunioes').insert({
      atletica_id: Number(form.atletica_id), tipo: form.tipo, data, pauta: form.pauta || null,
    })
    setSalvando(false)
    setMsg(error ? 'Não foi possível salvar: ' + error.message : 'Reunião agendada.')
    if (!error) { setForm((f) => ({ ...f, data: '', pauta: '' })); recarregar() }
  }

  async function excluir(x) {
    if (!window.confirm(`Excluir a reunião de ${x.atletica?.nome ?? ''} em ${fmtDataHora(x.data)}? Isso não pode ser desfeito.`)) return
    await supabase.from('reunioes').delete().eq('id', x.id)
    recarregar()
  }

  async function desagendar(x) {
    if (!window.confirm(`Desagendar a reunião de ${x.atletica?.nome ?? ''}? Se for de 6 ou 3 meses, ela volta para Reuniões sugeridas.`)) return
    await supabase.from('reunioes').update({ status: 'cancelada' }).eq('id', x.id)
    recarregar()
  }

  async function alternarSino(x) {
    await supabase.from('reunioes').update({ notificar: x.notificar === false }).eq('id', x.id)
    recarregar()
  }

  async function marcarRealizada(id) {
    await supabase.from('reunioes').update({ status: 'realizada' }).eq('id', id)
    recarregar()
  }

  if (carregando) return <p className="legenda">Carregando…</p>

  return (
    <>
      <header className="topo">
        <div>
          <h1>{modo === 'futuras' ? 'Reuniões futuras' : 'Reuniões sugeridas'}</h1>
          <p className="legenda">{modo === 'futuras'
            ? 'Reuniões já marcadas, por ordem de data.'
            : 'O app sugere as reuniões de 6 e 3 meses pelas datas de contrato. Clique em Agendar e confirme o horário.'}</p>
        </div>
        <div role="group" aria-label="Tipo de reunião" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ABAS.map((t) => (
            <button key={t} className="chip" aria-pressed={aba === t} onClick={() => setAba(t)}>
              {t === 'todas' ? 'Todas' : TIPOS[t].rotulo}
            </button>
          ))}
        </div>
      </header>

      {erro && <p className="erro">Erro ao carregar dados: {erro}</p>}

      <div className="linha" style={{ alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 560px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {meses.length === 0 && <div className="cartao"><p className="legenda">{modo === 'futuras' ? 'Nenhuma reunião marcada.' : 'Nenhuma reunião para agendar agora.'}</p></div>}
          {meses.map(([mes, itens]) => (
            <div className="cartao" key={mes} style={{ gap: 4 }}>
              <h2 style={{ marginBottom: 8, color: mes === 'Data prevista já passou' || mes.startsWith('Já passaram') ? 'var(--vermelho-escuro)' : undefined }}>{mes}</h2>
              {itens.map((x) => (
                <div className="item" key={(x.id ?? 's') + '-' + x.atletica_id + x.tipo}>
                  <div className={'data' + (x.sugestao ? (x.atrasada ? ' passou' : '') : ' marcada')}>
                    {x.sugestao ? (x.atrasada ? 'Data passou' : 'Sugerida') : x.data ? fmtDataHora(x.data) : 'Sem data'}
                  </div>
                  <div style={{ flex: '1 1 220px' }}>
                    <strong><Link to={`/atletica/${x.atletica_id}`}>{x.atletica?.nome}</Link></strong>
                    <p className="legenda">
                      {x.sugestao ? `Previsão ${fmtData(x.alvo)} · ` : ''}contrato até {fmtData(x.atletica?.fim_contrato)}
                    </p>
                  </div>
                  <Pill cor={TIPOS[x.tipo].cor}>{TIPOS[x.tipo].rotulo}</Pill>
                  {x.sugestao
                    ? <button className="chip" onClick={() => preencher(x)}>Agendar</button>
                    : <>
                        <button className="chip" onClick={() => alternarSino(x)} aria-pressed={x.notificar !== false}
                          aria-label={x.notificar !== false ? 'Notificações ligadas para esta reunião. Tocar para desligar' : 'Notificações desligadas para esta reunião. Tocar para ligar'}
                          title={x.notificar !== false ? 'Notificação ligada' : 'Notificação desligada'}
                          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 40, padding: 0,
                            ...(x.notificar !== false ? { background: 'var(--vermelho-claro)', borderColor: 'var(--vermelho-claro)', color: 'var(--vermelho-escuro)' } : { color: 'var(--texto-suave)' }) }}>
                          <Icone nome={x.notificar !== false ? 'sino' : 'sino-off'} tamanho={18} />
                        </button>
                        <button className="chip" onClick={() => marcarRealizada(x.id)}>Marcar realizada</button>
                        <button className="chip" onClick={() => setEditId(editId === x.id ? null : x.id)}>Editar</button>
                        <button className="chip" onClick={() => desagendar(x)}>Desagendar</button>
                        <button className="chip" style={{ color: 'var(--vermelho-escuro)' }} onClick={() => excluir(x)}>Excluir</button>
                      </>}
                  {editId === x.id && !x.sugestao && (
                    <EditarReuniao reuniao={x} atleticas={atleticas} onPronto={(ok) => { setEditId(null); if (ok) recarregar() }} />
                  )}
                </div>
              ))}
            </div>
          ))}
        </section>

        <aside style={{ flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form id="nova" className="cartao" onSubmit={salvar}>
            <h2>Nova reunião</h2>
            <div className="campo">
              <label htmlFor="atl">Atlética</label>
              <select id="atl" required value={form.atletica_id} onChange={(e) => setForm({ ...form, atletica_id: e.target.value })}>
                <option value="">Escolha…</option>
                {atleticas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </div>
            <div className="campo">
              <span>Motivo</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {['apresentacao', 'a_pedido', '6_meses', '3_meses', 'troca_gestao'].map((t) => (
                  <button type="button" key={t} className="chip" aria-pressed={form.tipo === t} onClick={() => setForm({ ...form, tipo: t })}>
                    {TIPOS[t].rotulo}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <div className="campo" style={{ flex: 1 }}>
                <label htmlFor="dt">Data</label>
                <input id="dt" type="date" required value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
              </div>
              <div className="campo" style={{ flex: 1 }}>
                <label htmlFor="hr">Horário</label>
                <input id="hr" type="time" value={form.hora} onChange={(e) => setForm({ ...form, hora: e.target.value })} />
              </div>
            </div>
            <div className="campo">
              <label htmlFor="pauta">Pauta</label>
              <textarea id="pauta" rows="3" value={form.pauta} onChange={(e) => setForm({ ...form, pauta: e.target.value })} />
            </div>
            <button className="btn" disabled={salvando}>{salvando ? 'Salvando…' : 'Agendar reunião'}</button>
            {msg && <p className="legenda" role="status">{msg}</p>}
          </form>

          <section className="cartao" style={{ background: 'var(--inverso-fundo)', color: 'var(--inverso-texto)' }}>
            <h2 style={{ fontSize: 18 }}>Regras automáticas</h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>6 meses e 3 meses antes do fim do contrato: reunião de balanço da parceria.</p>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>Sugestões aparecem até 100 dias antes da data prevista e continuam na lista até 60 dias depois dela.</p>
          </section>
        </aside>
      </div>
    </>
  )
}
