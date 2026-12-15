import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useDados } from '../lib/useDados'
import { CORES_PILL, STATUS, STORIES_COR, STORIES_OPCOES, TIPOS, reelsDevidos, reelsFaltando, LIMITE_PENDENCIA_REELS, temPendenciaReels, arrobaInsta, fmtData, mesesParceria, tempoDesdeInicio, tempoParaFim, semanasParceria, fmtDataHora, sugestoes } from '../lib/regras'
import { Icone, Numero, Pill } from '../components/ui'
import Calendario from '../components/Calendario'

const FILTROS = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'stories', rotulo: 'Stories pendentes' },
  { id: 'reels', rotulo: 'Reels com pendência' },
]

// Célula de tempo em destaque; perto do fim (até 3 meses) fica em vermelho.
function TempoCelula({ t, alerta }) {
  if (!t) return <span className="legenda">—</span>
  const perto = alerta && !t.encerrado && t.meses !== undefined && t.meses < 3
  const cor = t.encerrado || t.futuro ? 'var(--texto-suave)' : perto ? 'var(--vermelho-escuro)' : 'var(--grafite)'
  return <strong style={{ fontSize: 15, color: cor, whiteSpace: 'nowrap' }}>{t.texto}</strong>
}

// Resultado: avaliação subjetiva dos reels, só para consulta na tabela.
const RESULTADO_COR = { 'Cumpriu': 'verde', 'Cumpriu parcialmente': 'amarelo', 'Não cumpriu': 'vermelho' }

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
        style={{ width: 56, minHeight: 36, borderRadius: 8, border: '1px solid var(--borda-campo)', padding: '0 6px', fontWeight: 700,
          color: atrasado ? 'var(--vermelho-escuro)' : 'var(--grafite)' }} />
      <span style={{ fontWeight: 700 }}>/ {devidos ?? '—'}</span>
    </span>
  )
}

// Lista compacta de pendências: uma linha por atlética, com rolagem se passar de ~8 itens.
function ListaPendencias({ titulo, cor, fundo, itens, vazio }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: cor }} aria-hidden="true" />
        <strong style={{ fontSize: 15 }}>{titulo}</strong>
        <span className="legenda" style={{ fontSize: 13 }}>({itens.length})</span>
      </div>
      {itens.length === 0 ? <p className="legenda" style={{ fontSize: 13 }}>{vazio}</p> : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 320, overflowY: 'auto' }}>
          {itens.map((i) => (
            <li key={i.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, background: fundo, fontSize: 14 }}>
              <Link to={`/atletica/${i.id}`} style={{ fontWeight: 700, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.nome}</Link>
              {i.info && <span className="legenda" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{i.info}</span>}
              {i.destaque && <strong style={{ color: 'var(--vermelho-escuro)', fontSize: 13, whiteSpace: 'nowrap' }}>{i.destaque}</strong>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Painel({ usuario }) {
  const { atleticas, reunioes, carregando, erro, recarregar } = useDados()
  const [filtro, setFiltro] = useState('todas')
  const [busca, setBusca] = useState('')

  const hoje = new Date()
  const sug = useMemo(() => sugestoes(atleticas, reunioes), [atleticas, reunioes])
  // Bimestre atual: jan–fev, mar–abr, …, nov–dez. Só contam sugestões previstas para esses 2 meses.
  const mesIni = Math.floor(hoje.getMonth() / 2) * 2
  const noBimestre = sug.filter((s) => s.alvo.getFullYear() === hoje.getFullYear() && Math.floor(s.alvo.getMonth() / 2) * 2 === mesIni)
  const nomeMes = (m) => new Date(2000, m, 1).toLocaleDateString('pt-BR', { month: 'long' })
  const rotuloBimestre = `${nomeMes(mesIni)} e ${nomeMes(mesIni + 1)}`
  // Mostra desde o início de hoje: a reunião de hoje não some depois que o horário passa.
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const proximas = reunioes
    .filter((r) => r.status === 'agendada' && r.data && new Date(r.data) >= inicioHoje)
    .sort((a, b) => new Date(a.data) - new Date(b.data))
    .slice(0, 5)
  const porId = Object.fromEntries(atleticas.map((a) => [a.id, a]))

  const storiesBaixo = atleticas.filter((a) => a.stories === 'Ruim' || a.stories === 'Irregular')
  const reelsPend = atleticas.filter(temPendenciaReels).sort((x, y) => reelsFaltando(y) - reelsFaltando(x))

  let linhas = atleticas
  if (filtro === 'stories') linhas = storiesBaixo
  if (filtro === 'reels') linhas = reelsPend
  if (busca) linhas = linhas.filter((a) => a.nome.toLowerCase().includes(busca.toLowerCase()))

  async function mudarReels(id, valor) {
    await supabase.from('atleticas').update({ reels_postados: valor, atualizado_em: new Date() }).eq('id', id)
    recarregar()
  }

  async function mudarCampo(id, campo, valor) {
    await supabase.from('atleticas').update({ [campo]: valor, atualizado_em: new Date() }).eq('id', id)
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

  // Conta nova, sem atléticas: tela de boas-vindas com cadastro e importação.
  if (!atleticas.length) return (
    <>
      <header className="topo">
        <div>
          <p className="legenda">{hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1>Olá, {usuario?.user_metadata?.nome || usuario?.email?.split('@')[0]}</h1>
        </div>
      </header>
      {erro && <p className="erro">Erro ao carregar dados: {erro}</p>}
      <section className="cartao" style={{ alignItems: 'flex-start', gap: 16, padding: 32 }}>
        <h2 style={{ fontSize: 24 }}>Bem-vindo! Vamos montar o seu painel</h2>
        <p style={{ margin: 0, lineHeight: 1.6, maxWidth: 640 }}>
          Seu painel ainda está vazio. Cadastre as atléticas que você acompanha: uma por uma, ou todas de uma vez
          importando o banco de dados do Notion. Só você vê as suas atléticas.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <Link className="btn" to="/importar">Importar do Notion</Link>
          <Link className="chip" to="/nova" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>+ Cadastrar uma atlética</Link>
        </div>
        <p className="legenda">Enquanto isso, Mensagens prontas, Manual de monitoramento e Links importantes já estão liberados no menu.</p>
      </section>
    </>
  )

  return (
    <>
      <header className="topo">
        <div>
          <p className="legenda">{hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1>Olá, {usuario?.user_metadata?.nome || usuario?.email?.split('@')[0]}</h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <label htmlFor="busca" className="sr-only">Buscar atlética</label>
          <input id="busca" type="search" placeholder="Buscar atlética…" value={busca} onChange={(e) => setBusca(e.target.value)}
            style={{ minHeight: 44, width: 240, border: '1px solid var(--borda-campo)', borderRadius: 12, padding: '0 14px' }} />
          <Link className="chip" to="/nova" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>+ Nova atlética</Link>
          <Link className="chip" to="/importar" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Importar do Notion</Link>
          <Link className="btn" to="/reunioes"><Icone nome="mais" tamanho={18} />Agendar reunião</Link>
        </div>
      </header>

      {erro && <p className="erro">Erro ao carregar dados: {erro}</p>}

      <section className="kpis" aria-label="Resumo">
        <div className="kpi"><span className="legenda">Atléticas parceiras</span><strong>{atleticas.length}</strong></div>
        <div className="kpi"><span className="legenda">Stories pendentes</span><strong className="alerta">{storiesBaixo.length}</strong>
          <span className="legenda">{atleticas.filter((a) => a.stories === 'Ruim').length} ruins · {atleticas.filter((a) => a.stories === 'Irregular').length} irregulares · {atleticas.filter((a) => !a.stories).length} sem avaliação</span></div>
        <div className="kpi"><span className="legenda">Reels com pendência</span><strong className="alerta">{reelsPend.length}</strong>
          <span className="legenda">faltando 3 ou mais reels</span></div>
        <Link to="/sugeridas" className="kpi" style={{ textDecoration: 'none', color: 'inherit' }}>
          <span className="legenda">Reuniões a agendar</span><strong>{noBimestre.length}</strong>
          <span className="legenda">previstas para {rotuloBimestre}</span></Link>
      </section>

      <div className="linha">
        <section className="cartao" style={{ flexGrow: 2 }}>
          <h2>Próximas reuniões</h2>
          {proximas.length === 0 && <p className="legenda">Nenhuma reunião marcada.</p>}
          {proximas.map((r) => (
            <div className="item" key={r.id}>
              <div className="data marcada">{fmtDataHora(r.data)}</div>
              <div style={{ flex: 1 }}><strong><Link to={`/atletica/${r.atletica_id}`}>{porId[r.atletica_id]?.nome}</Link></strong>
                <p className="legenda">{TIPOS[r.tipo].rotulo}{new Date(r.data) < hoje ? ' · horário já passou' : ''}</p></div>
              {new Date(r.data) < hoje && (
                <button className="chip" onClick={async () => { await supabase.from('reunioes').update({ status: 'realizada' }).eq('id', r.id); recarregar() }}>Marcar realizada</button>
              )}
            </div>
          ))}
          <Link to="/reunioes" style={{ fontWeight: 700 }}>Ver agenda completa</Link>
          <Calendario reunioes={reunioes} porId={porId} />
        </section>

        <section className="cartao" style={{ flexGrow: 3 }}>
          <h2>Precisa da sua atenção</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
            <ListaPendencias titulo="Reels" cor="var(--vermelho)" fundo="var(--aviso-vermelho)" vazio="Nenhuma pendência de reels."
              itens={reelsPend.map((a) => ({ id: a.id, nome: a.nome, info: `${a.reels_postados ?? 0}/${reelsDevidos(a)}`, destaque: `−${reelsFaltando(a)}` }))} />
            <ListaPendencias titulo="Stories pendentes" cor="#C98200" fundo="var(--aviso-amarelo)" vazio="Nenhuma pendência de stories."
              itens={storiesBaixo.map((a) => ({ id: a.id, nome: a.nome, info: a.stories }))} />
          </div>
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
            <thead><tr><th>Atlética</th><th>Reels</th><th>Resultado</th><th>Stories</th><th>Quantidade de semanas</th><th>Tempo desde o início</th><th>Tempo para o fim</th><th>Contrato</th><th>Cidade</th><th>Entrar em contato?</th><th>Status</th></tr></thead>
            <tbody>
              {linhas.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Numero n={a.numero} />
                      <div>
                        <span style={{ position: 'relative', display: 'inline-block', paddingRight: 10 }}>
                          <Link to={`/atletica/${a.id}`} style={{ fontWeight: 700 }}>{a.nome}</Link>
                          {a.pendencias && a.pendencias.trim() && (
                            <span title={'Pendência: ' + a.pendencias} aria-label="Tem pendência anotada"
                              style={{ position: 'absolute', top: -2, right: 0, width: 9, height: 9, borderRadius: '50%', background: '#E0A100', boxShadow: '0 0 0 2px var(--cartao)' }} />
                          )}
                        </span>
                        {a.instagram && (
                          <div><a href={a.instagram} target="_blank" rel="noreferrer" style={{ fontSize: 13, color: 'var(--texto-suave)' }}>{arrobaInsta(a.instagram)}</a></div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <ReelsCelula a={a} onSalvar={(v) => mudarReels(a.id, v)} />
                    {a.reels_por_ano && <div style={{ marginTop: 4 }}><Pill cor="amarelo">Regra própria: {a.reels_por_ano}/ano</Pill></div>}
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={'res' + a.id}>Resultado dos reels de {a.nome}</label>
                    <select id={'res' + a.id} value={a.resultado || ''} onChange={(e) => mudarCampo(a.id, 'resultado', e.target.value || null)}
                      style={{ minHeight: 36, borderRadius: 999, padding: '0 10px', fontWeight: 700, border: '1px solid var(--borda-campo)', ...CORES_PILL[RESULTADO_COR[a.resultado] || 'cinza'] }}>
                      <option value="">—</option>{Object.keys(RESULTADO_COR).map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={'st' + a.id}>Stories de {a.nome}</label>
                    <select id={'st' + a.id} value={a.stories || ''} onChange={(e) => mudarStories(a.id, e.target.value)}
                      style={{ minHeight: 36, borderRadius: 999, padding: '0 10px', fontWeight: 700, border: '1px solid var(--borda-campo)', ...CORES_PILL[STORIES_COR[a.stories] || 'cinza'] }}>
                      <option value="">Sem avaliação</option>{STORIES_OPCOES.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 700, fontSize: 15 }}>
                    {(() => { const n = semanasParceria(a); return n === null ? '—' : `${n} ${n === 1 ? 'semana' : 'semanas'}` })()}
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
                  <td>{a.cidade ? `${a.cidade}/${a.estado}` : '—'}</td>
                  <td>
                    <label className="sr-only" htmlFor={'cont' + a.id}>Entrar em contato com {a.nome}?</label>
                    <select id={'cont' + a.id} value={a.entrar_contato === true ? 'sim' : a.entrar_contato === false ? 'nao' : ''}
                      onChange={(e) => mudarCampo(a.id, 'entrar_contato', e.target.value === '' ? null : e.target.value === 'sim')}
                      style={{ minHeight: 36, borderRadius: 999, padding: '0 10px', fontWeight: 700, border: '1px solid var(--borda-campo)',
                        ...CORES_PILL[a.entrar_contato === true ? 'vermelho' : a.entrar_contato === false ? 'verde' : 'cinza'] }}>
                      <option value="">—</option><option value="sim">Sim</option><option value="nao">Não</option>
                    </select>
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={'status' + a.id}>Status de {a.nome}</label>
                    <select id={'status' + a.id} value={a.status || ''} onChange={(e) => mudarStatus(a.id, e.target.value)}
                      style={{ minHeight: 36, borderRadius: 999, padding: '0 10px', fontWeight: 700, border: '1px solid var(--borda-campo)', ...(STATUS[a.status] || {}) }}>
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
