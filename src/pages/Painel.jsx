import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useDados } from '../lib/useDados'
import { STATUS, STORIES_COR, TIPOS, reelsDevidos, reelsFaltando, LIMITE_PENDENCIA_REELS, temPendenciaReels, arrobaInsta, fmtData, mesesParceria, tempoDesdeInicio, tempoParaFim, fmtDataHora, sugestoes } from '../lib/regras'
import { Icone, Pill } from '../components/ui'
import Calendario from '../components/Calendario'

const FILTROS = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'stories', rotulo: 'Stories < 50%' },
  { id: 'reels', rotulo: 'Reels com pendência' },
]

// Célula de tempo em destaque; perto do fim (até 3 meses) fica em vermelho.
function TempoCelula({ t, alerta }) {
  if (!t) return <span className="legenda">—</span>
  const perto = alerta && !t.encerrado && t.meses !== undefined && t.meses < 3
  const cor = t.encerrado || t.futuro ? 'var(--texto-suave)' : perto ? 'var(--vermelho-escuro)' : 'var(--grafite)'
  return <strong style={{ fontSize: 15, color: cor, whiteSpace: 'nowrap' }}>{t.texto}</strong>
}

// Reels: X (postados, editável) / Y (devidos até hoje, calculado). Vermelho se X < Y.
function ReelsCelula({ a, onSalvar }) {
  const devidos = reelsDevidos(a)
  const [valor, setValor] = useState(a.reels_postados ?? 0)
  useEffect(() => { setValor(a.reels_postados ?? 0) }, [a.reels_postados])
  const atrasado = devidos !== null && devidos - (parseInt(valor, 10) || 0) >= LIMITE_PENDENCIA_REELS
  function salvar() {
    const n = Math.max(0, parseInt(valor, 10) || 0)
    if (n !== (a.reels_postados ?? 0)) onSalvar(n)
    setValor(n)
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
      <label className="sr-only" htmlFor={'reels' + a.id}>Reels postados por {a.nome}</label>
      <input id={'reels' + a.id} type="number" min="0" value={valor}
        onChange={(e) => setValor(e.target.value)} onBlur={salvar}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        style={{ width: 56, minHeight: 36, borderRadius: 8, border: '1px solid #CFD0D4', padding: '0 6px', fontWeight: 700,
          color: atrasado ? 'var(--vermelho-escuro)' : 'var(--grafite)' }} />
      <span style={{ fontWeight: 700 }}>/ {devidos ?? '—'}</span>
    </span>
  )
}

export default function Painel({ usuario }) {
  const { atleticas, reunioes, carregando, erro, recarregar } = useDados()
  const [filtro, setFiltro] = useState('todas')
  const [busca, setBusca] = useState('')

  const hoje = new Date()
  const sug = useMemo(() => sugestoes(atleticas, reunioes), [atleticas, reunioes])
  const atrasadas = sug.filter((s) => s.atrasada)
  const proximas = reunioes.filter((r) => r.status === 'agendada' && r.data && new Date(r.data) >= hoje).slice(0, 4)
  const porId = Object.fromEntries(atleticas.map((a) => [a.id, a]))

  const storiesBaixo = atleticas.filter((a) => a.stories === '<50%')
  const reelsPend = atleticas.filter(temPendenciaReels).sort((x, y) => reelsFaltando(y) - reelsFaltando(x))

  let linhas = atleticas
  if (filtro === 'stories') linhas = storiesBaixo
  if (filtro === 'reels') linhas = reelsPend
  if (busca) linhas = linhas.filter((a) => a.nome.toLowerCase().includes(busca.toLowerCase()))

  async function mudarReels(id, valor) {
    await supabase.from('atleticas').update({ reels_postados: valor, atualizado_em: new Date() }).eq('id', id)
    recarregar()
  }

  async function mudarStatus(id, valor) {
    await supabase.from('atleticas').update({ status: valor || null, atualizado_em: new Date() }).eq('id', id)
    recarregar()
  }

  async function mudarStories(id, valor) {
    await supabase.from('atleticas').update({ stories: valor || null, atualizado_em: new Date() }).eq('id', id)
    recarregar()
  }

  if (carregando) return <p className="legenda">Carregando…</p>

  return (
    <>
      <header className="topo">
        <div>
          <p className="legenda">{hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1>Olá{usuario?.email ? `, ${usuario.email.split('@')[0]}` : ''}</h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <label htmlFor="busca" className="sr-only">Buscar atlética</label>
          <input id="busca" type="search" placeholder="Buscar atlética…" value={busca} onChange={(e) => setBusca(e.target.value)}
            style={{ minHeight: 44, width: 240, border: '1px solid #CFD0D4', borderRadius: 12, padding: '0 14px' }} />
          <Link className="btn" to="/reunioes"><Icone nome="mais" tamanho={18} />Agendar reunião</Link>
        </div>
      </header>

      {erro && <p className="erro">Erro ao carregar dados: {erro}</p>}

      <section className="kpis" aria-label="Resumo">
        <div className="kpi"><span className="legenda">Atléticas parceiras</span><strong>{atleticas.length}</strong>
          <span className="legenda">{atleticas.filter((a) => a.tipo === 'Premium').length} Premium · {atleticas.filter((a) => a.tipo === 'Elite').length} Elite</span></div>
        <div className="kpi"><span className="legenda">Stories abaixo de 50%</span><strong className="alerta">{storiesBaixo.length}</strong>
          <span className="legenda">{atleticas.filter((a) => a.stories === '100%').length} em 100%</span></div>
        <div className="kpi"><span className="legenda">Reels com pendência</span><strong className="alerta">{reelsPend.length}</strong>
          <span className="legenda">faltando 3 ou mais reels</span></div>
        <div className="kpi"><span className="legenda">Reuniões a agendar</span><strong>{sug.length}</strong>
          <span className="legenda">{atrasadas.length} atrasada(s)</span></div>
      </section>

      <div className="linha">
        <section className="cartao" style={{ flexGrow: 3 }}>
          <h2>Precisa da sua atenção</h2>
          {atrasadas.map((s) => (
            <div className="aviso" key={s.atletica_id + s.tipo}>
              <span className="ponto" />
              <div><strong><Link to={`/atletica/${s.atletica.id}`}>{s.atletica.nome}</Link> · reunião de {TIPOS[s.tipo].rotulo} atrasada</strong>
                <span className="legenda">Era para {fmtData(s.alvo)} · contrato até {fmtData(s.atletica.fim_contrato)}</span></div>
              <Link to="/sugeridas">Agendar</Link>
            </div>
          ))}
          {reelsPend.map((a) => (
            <div className="aviso" key={'r' + a.id}>
              <span className="ponto" />
              <div><strong><Link to={`/atletica/${a.id}`}>{a.nome}</Link> · faltam {reelsFaltando(a)} reels</strong>
                <span className="legenda">Reels {a.reels_postados ?? 0}/{reelsDevidos(a) ?? '?'}</span></div>
            </div>
          ))}
          {sug.filter((s) => !s.atrasada).slice(0, 3).map((s) => (
            <div className="aviso amarelo" key={'s' + s.atletica_id + s.tipo}>
              <span className="ponto" />
              <div><strong>{s.atletica.nome} · {TIPOS[s.tipo].rotulo}</strong>
                <span className="legenda">Sugerida para {fmtData(s.alvo)}</span></div>
              <Link to="/sugeridas">Ver</Link>
            </div>
          ))}
          {!atrasadas.length && !reelsPend.length && !sug.length && <p className="legenda">Tudo em dia.</p>}
        </section>

        <section className="cartao" style={{ flexGrow: 2 }}>
          <h2>Próximas reuniões</h2>
          {proximas.length === 0 && <p className="legenda">Nenhuma reunião marcada.</p>}
          {proximas.map((r) => (
            <div className="item" key={r.id}>
              <div className="data marcada">{fmtDataHora(r.data)}</div>
              <div style={{ flex: 1 }}><strong><Link to={`/atletica/${r.atletica_id}`}>{porId[r.atletica_id]?.nome}</Link></strong>
                <p className="legenda">{TIPOS[r.tipo].rotulo}</p></div>
            </div>
          ))}
          <Link to="/reunioes" style={{ fontWeight: 700 }}>Ver agenda completa</Link>
          <Calendario reunioes={reunioes} porId={porId} />
        </section>
      </div>

      <section className="cartao">
        <div className="topo">
          <h2>Atléticas e entregas</h2>
          <div role="group" aria-label="Filtro" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {FILTROS.map((f) => (
              <button key={f.id} className="chip" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>{f.rotulo}</button>
            ))}
          </div>
        </div>
        <div className="tabela-box">
          <table>
            <thead><tr><th>Atlética</th><th>Cidade</th><th>Plano</th><th>Reels</th><th>Stories</th><th>Tempo desde o início</th><th>Tempo para o fim</th><th>Contrato</th><th>Status</th></tr></thead>
            <tbody>
              {linhas.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link to={`/atletica/${a.id}`} style={{ fontWeight: 700 }}>{a.nome}</Link>
                    {a.instagram && (
                      <div><a href={a.instagram} target="_blank" rel="noreferrer" style={{ fontSize: 13, color: 'var(--texto-suave)' }}>{arrobaInsta(a.instagram)}</a></div>
                    )}
                  </td>
                  <td>{a.cidade ? `${a.cidade}/${a.estado}` : '—'}</td>
                  <td>{a.tipo || '—'}</td>
                  <td>
                    <ReelsCelula a={a} onSalvar={(v) => mudarReels(a.id, v)} />
                    {a.reels_por_ano && <div style={{ marginTop: 4 }}><Pill cor="amarelo">Regra própria: {a.reels_por_ano}/ano</Pill></div>}
                  </td>
                  <td>
                    <Pill cor={STORIES_COR[a.stories] || 'cinza'}>{a.stories || 'Sem dado'}</Pill>{' '}
                    <label className="sr-only" htmlFor={'st' + a.id}>Alterar stories de {a.nome}</label>
                    <select id={'st' + a.id} value={a.stories || ''} onChange={(e) => mudarStories(a.id, e.target.value)}>
                      <option value="">—</option><option>100%</option><option>&gt;50%</option><option>&lt;50%</option>
                    </select>
                  </td>
                  <td><TempoCelula t={tempoDesdeInicio(a.inicio_contrato)} /></td>
                  <td><TempoCelula t={tempoParaFim(a.fim_contrato)} alerta /></td>
                  <td style={{ fontSize: 13, color: 'var(--texto-suave)', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
                    {a.inicio_contrato || a.fim_contrato ? (
                      <>
                        <div>Início: {fmtData(a.inicio_contrato)}</div>
                        <div>Fim: {fmtData(a.fim_contrato)}</div>
                        <div>{(() => { const m = mesesParceria(a.inicio_contrato, a.fim_contrato); return m === null ? '' : `Parceria de ${m} ${m === 1 ? 'mês' : 'meses'}` })()}</div>
                      </>
                    ) : '—'}
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={'status' + a.id}>Status de {a.nome}</label>
                    <select id={'status' + a.id} value={a.status || ''} onChange={(e) => mudarStatus(a.id, e.target.value)}
                      style={{ minHeight: 36, borderRadius: 999, padding: '0 10px', fontWeight: 700, border: '1px solid #CFD0D4', ...(STATUS[a.status] || {}) }}>
                      {!STATUS[a.status] && <option value="">—</option>}
                      {Object.keys(STATUS).map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
