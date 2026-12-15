import { Fragment, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STATUS, STORIES_COR, fmtData, mesesParceria, semanasParceria, tempoDesdeInicio, tempoParaFim } from '../lib/regras'
import { Numero, Pill } from '../components/ui'

// Vitrine de relatório (somente leitura). Cada linha é uma "foto" guardada na tabela "avaliacoes":
// não lê nem altera a tabela principal de atléticas, nem se liga a nenhuma outra aba.

const RESULTADO_COR = { 'Cumpriu': 'verde', 'Cumpriu parcialmente': 'amarelo', 'Não cumpriu': 'vermelho', 'Nova': 'azul' }
const SITUACAO_COR = { 'Dentro do combinado': 'verde', 'Atenção necessária': 'amarelo', 'Fora do combinado': 'vermelho' }

function Tempo({ t }) {
  if (!t) return <span className="legenda">—</span>
  return <strong style={{ fontSize: 15, whiteSpace: 'nowrap', color: t.futuro || t.encerrado ? 'var(--texto-suave)' : 'var(--grafite)' }}>{t.texto}</strong>
}

function Lista({ texto }) {
  if (!texto) return <span className="legenda">—</span>
  return (
    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4, lineHeight: 1.5 }}>
      {texto.split('\n').filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
    </ul>
  )
}

export default function Avaliacao({ periodo, titulo }) {
  const [linhas, setLinhas] = useState([])
  const [aberta, setAberta] = useState(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    (async () => {
      setCarregando(true)
      const av = await supabase.from('avaliacoes').select('*').eq('periodo', periodo).order('ordem')
      setErro(av.error?.message || '')
      setLinhas(av.data ?? [])
      setAberta(null)
      setCarregando(false)
    })()
  }, [periodo])

  if (carregando) return <p className="legenda">Carregando…</p>

  const ref = linhas[0]?.data_referencia
  const conta = (s) => linhas.filter((l) => l.situacao === s).length
  const contaRes = (s) => linhas.filter((l) => l.resultado === s).length
  const temSituacao = linhas.some((l) => l.situacao)
  const ehJunAgo = periodo.startsWith('Junho')

  return (
    <>
      <header className="topo">
        <div>
          <p className="legenda">Relatório de {fmtData(ref)} · dados da época, somente leitura</p>
          <h1>{titulo}</h1>
        </div>
      </header>

      {erro && <p className="erro">Erro ao carregar: {erro}</p>}

      <section className="kpis" aria-label="Resumo do relatório">
        <div className="kpi"><span className="legenda">Atléticas acompanhadas</span><strong>{linhas.length}</strong></div>
        {temSituacao ? (
          <>
            <div className="kpi"><span className="legenda">Dentro do combinado</span><strong style={{ color: 'var(--verde-texto)' }}>{conta('Dentro do combinado')}</strong></div>
            <div className="kpi"><span className="legenda">Atenção necessária</span><strong style={{ color: 'var(--amarelo-texto)' }}>{conta('Atenção necessária')}</strong></div>
            <div className="kpi"><span className="legenda">Fora do combinado</span><strong className="alerta">{conta('Fora do combinado')}</strong></div>
            <div className="kpi"><span className="legenda">Novas / não avaliáveis</span><strong>{linhas.filter((l) => !l.situacao).length}</strong></div>
          </>
        ) : (
          <>
            <div className="kpi"><span className="legenda">Cumpriu</span><strong style={{ color: 'var(--verde-texto)' }}>{contaRes('Cumpriu')}</strong></div>
            <div className="kpi"><span className="legenda">Cumpriu parcialmente</span><strong style={{ color: 'var(--amarelo-texto)' }}>{contaRes('Cumpriu parcialmente')}</strong></div>
            <div className="kpi"><span className="legenda">Não cumpriu</span><strong className="alerta">{contaRes('Não cumpriu')}</strong></div>
            <div className="kpi"><span className="legenda">Stories pendentes</span><strong className="alerta">{linhas.filter((l) => l.stories === 'Ruim' || l.stories === 'Irregular').length}</strong></div>
          </>
        )}
      </section>

      <section className="cartao">
        <div className="topo">
          <h2>Atléticas no período</h2>
          <span className="legenda">Toque numa linha para ver links, pontos positivos, problemas e pendências.</span>
        </div>
        <div className="tabela-box">
          <table>
            <thead><tr><th>Atlética</th><th>Reels</th><th>Resultado</th><th>Stories</th><th>Quantidade de semanas</th><th>Tempo desde o início</th><th>Tempo para o fim</th><th>Contrato</th><th>Cidade</th><th>Entrar em contato?</th><th>Status</th></tr></thead>
            <tbody>
              {linhas.map((l) => {
                const a = l // a "foto" já traz número, cidade e datas do contrato
                const sem = semanasParceria(a, ref)
                const meses = mesesParceria(a.inicio_contrato, a.fim_contrato)
                const aberto = aberta === l.id
                return (
                  <Fragment key={l.id}>
                    <tr onClick={() => setAberta(aberto ? null : l.id)} style={{ cursor: 'pointer', background: aberto ? 'var(--fundo)' : undefined }}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Numero n={a.numero} />
                          <div>
                            <strong>{l.nome}</strong>
                            <div className="legenda" style={{ fontSize: 12 }}>{aberto ? '▲ fechar detalhes' : '▼ ver detalhes'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong style={{ fontSize: 15 }}>{l.geral_esperados === null && l.geral_realizados === null ? '—' : `${l.geral_realizados ?? 0}/${l.geral_esperados ?? '?'}`}</strong>
                        {l.periodo_esperados !== null && <div className="legenda" style={{ fontSize: 12 }}>No período: {l.periodo_realizados ?? '?'}/{l.periodo_esperados}</div>}
                      </td>
                      <td>{l.resultado ? <Pill cor={RESULTADO_COR[l.resultado]}>{l.resultado}</Pill> : '—'}</td>
                      <td>{l.stories ? <Pill cor={STORIES_COR[l.stories]}>{l.stories}</Pill> : <span className="legenda">Sem avaliação</span>}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700, fontSize: 15 }}>{sem === null ? '—' : `${sem} ${sem === 1 ? 'semana' : 'semanas'}`}</td>
                      <td><Tempo t={tempoDesdeInicio(a.inicio_contrato, ref)} /></td>
                      <td><Tempo t={tempoParaFim(a.fim_contrato, ref)} /></td>
                      <td style={{ fontSize: 13, color: 'var(--texto-suave)', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
                        <div>Início: {fmtData(a.inicio_contrato)}</div>
                        <div>Fim: {fmtData(a.fim_contrato)}</div>
                        {meses !== null && <div>Parceria de {meses} {meses === 1 ? 'mês' : 'meses'}</div>}
                      </td>
                      <td>{a.cidade ? `${a.cidade}/${a.estado}` : '—'}</td>
                      <td>{l.entrar_contato === null ? '—' : <Pill cor={l.entrar_contato ? 'vermelho' : 'verde'}>{l.entrar_contato ? 'Sim' : 'Não'}</Pill>}</td>
                      <td>
                        {l.status ? <span className="pill" style={STATUS[l.status]}>{l.status}</span>
                          : l.situacao ? <Pill cor={SITUACAO_COR[l.situacao]}>{l.situacao}</Pill>
                          : <Pill>Não avaliável</Pill>}
                      </td>
                    </tr>
                    {aberto && (
                      <tr>
                        <td colSpan={11} style={{ background: 'var(--fundo)', padding: 16 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                            {ehJunAgo && <>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <strong>Reels do período</strong>
                              {l.obs && <span className="legenda" style={{ fontSize: 13 }}>{l.obs}</span>}
                              {(l.links ?? []).length === 0 ? <span className="legenda">Sem links</span> : (l.links.map((k, i) => (
                                <a key={i} href={k.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{k.rotulo} ↗</a>
                              )))}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <strong style={{ color: 'var(--verde-texto)' }}>Pontos positivos</strong>
                              <Lista texto={l.positivos} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <strong style={{ color: 'var(--vermelho-escuro)' }}>Problemas identificados</strong>
                              <Lista texto={l.problemas} />
                            </div>
                            </>}
                            {ehJunAgo && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <strong>Pendência da MedCof com a atlética</strong>
                                <span style={{ lineHeight: 1.5 }}>{l.pendencia_medcof || 'Não'}</span>
                              </div>
                            )}
                            {!ehJunAgo && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <strong>Pendências anotadas</strong>
                                <span style={{ lineHeight: 1.5, whiteSpace: 'pre-line' }}>{l.pendencias || 'Nenhuma'}</span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {ehJunAgo && <section className="cartao">
        <h2>Considerações do responsável</h2>
        <p style={{ margin: 0, lineHeight: 1.6 }}>
          Acredito que grande parte do problema com minhas atléticas esteja no fato de eu ter entrado recentemente (há 1 mês) e também por a maioria
          das minhas atléticas serem novas na MedCof. Durante esse período, eu consegui me encontrar no Google Meet com 19 atléticas e muitas delas
          ainda não conheciam nosso manual da parceria.
        </p>
        <p style={{ margin: 0, lineHeight: 1.6 }}>
          Acredito que até o fim do ano eu consiga me conectar melhor com todas as atléticas e fazer com que tudo se encaixe como deveria. Estou também
          procurando entender melhor as demandas de cada atlética para conseguir ter um olhar mais individualizado com cada uma delas.
        </p>
        <div style={{ background: 'var(--aviso-amarelo)', borderRadius: 12, padding: '12px 16px', lineHeight: 1.55 }}>
          <strong>Critério unificado adotado:</strong> a atlética é considerada em dia quando a diferença entre os Reels exigíveis e os Reels realizados
          é de até 2 publicações. A regularidade de Stories passa a impactar o score de engajamento, mas não altera, sozinha, o status de cumprimento dos Reels.
        </div>
      </section>}
    </>
  )
}
