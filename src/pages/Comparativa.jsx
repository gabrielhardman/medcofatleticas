import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STORIES_COR, TIPOS, fmtData, mesesParceria, reelsDevidos, semanasParceria, tempoDesdeInicio, tempoParaFim } from '../lib/regras'
import { Numero, Pill } from '../components/ui'

// Status próprio da análise comparativa (não mexe no status do painel)
const STATUS_COMP = {
  'Completo': { background: 'var(--verde-fundo)', color: 'var(--verde-texto)', borderColor: '#9FD3AE' },
  'Alerta': { background: 'var(--amarelo-fundo)', color: 'var(--amarelo-texto)', borderColor: '#EBC777' },
  'Entrar em contato': { background: 'var(--vermelho-claro)', color: 'var(--vermelho-escuro)', borderColor: '#E9A6AA' },
}

// Análise comparativa 2026/2 — primeira versão: mesmas colunas do painel, só com as
// informações fixas das atléticas. As colunas de comparação ainda serão definidas.
function Tempo({ t }) {
  if (!t) return <span className="legenda">—</span>
  return <strong style={{ fontSize: 15, whiteSpace: 'nowrap', color: t.futuro || t.encerrado ? 'var(--texto-suave)' : 'var(--grafite)' }}>{t.texto}</strong>
}

const Vazio = () => <span className="legenda">—</span>

const RESULTADO_COR = { 'Cumpriu': 'verde', 'Cumpriu parcialmente': 'amarelo', 'Não cumpriu': 'vermelho', 'Nova': 'azul' }
// Hierarquia das categorias (maior = melhor), usada para a seta de evolução
const NIVEL_RESULTADO = { 'Não cumpriu': 1, 'Cumpriu parcialmente': 2, 'Cumpriu': 3 }
const NIVEL_STORIES = { 'Ruim': 1, 'Irregular': 2, 'Boa': 3, 'Muito boa': 4 }
// Seta comparando o 2º relatório com o 1º; sem seta se algum dos dois não tiver categoria comparável
function Seta({ antes, depois, niveis }) {
  const a = niveis[antes], d = niveis[depois]
  if (!a || !d) return null
  const [emoji, txt] = d > a ? ['⬆️', 'melhorou'] : d < a ? ['⬇️', 'piorou'] : ['➡️', 'manteve-se']
  return <span title={txt} aria-label={txt} style={{ fontSize: 16 }}>{emoji}</span>
}
const Linha = ({ children }) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>{children}</span>

function Resultado({ r, tem, antes }) {
  if (!tem) return <span className="legenda" style={{ fontSize: 13 }}>não estava</span>
  if (!r) return <Vazio />
  return <Linha><Pill cor={RESULTADO_COR[r] || 'cinza'}>{r}</Pill>{antes !== undefined && <Seta antes={antes} depois={r} niveis={NIVEL_RESULTADO} />}</Linha>
}

function Stories({ v, tem, antes }) {
  if (!tem) return <span className="legenda" style={{ fontSize: 13 }}>não estava</span>
  if (!v) return <span className="legenda" style={{ fontSize: 13 }}>Sem avaliação</span>
  return <Linha><Pill cor={STORIES_COR[v] || 'cinza'}>{v}</Pill>{antes !== undefined && <Seta antes={antes} depois={v} niveis={NIVEL_STORIES} />}</Linha>
}

// Reels postados num relatório. Atlética fora do relatório aparece como "não estava".
function Reels({ n, temRelatorio }) {
  if (!temRelatorio) return <span className="legenda" style={{ fontSize: 13 }}>não estava</span>
  if (n === null || n === undefined) return <Vazio />
  return <strong style={{ fontSize: 16 }}>{n}</strong>
}

// Avaliação final: resumo ao vivo do status escolhido em cada atlética (lê a mesma coluna da tabela)
const CATEGORIAS = [
  { chave: 'Completo', cor: '#2E9E55', pill: 'verde' },
  { chave: 'Alerta', cor: '#E0A526', pill: 'amarelo' },
  { chave: 'Entrar em contato', cor: '#D03B43', pill: 'vermelho' },
  { chave: null, rotulo: 'Sem status', cor: '#9AA0A6', pill: 'cinza' },
]

function Pizza({ grupos, total }) {
  const R = 90, C = 100
  let ang = -Math.PI / 2
  const fatias = grupos.filter((g) => g.lista.length > 0).map((g) => {
    const frac = g.lista.length / total
    const a0 = ang, a1 = ang + frac * 2 * Math.PI
    ang = a1
    if (frac >= 0.9999) return <circle key={g.rotulo} cx={C} cy={C} r={R} fill={g.cor} />
    const x0 = C + R * Math.cos(a0), y0 = C + R * Math.sin(a0)
    const x1 = C + R * Math.cos(a1), y1 = C + R * Math.sin(a1)
    const grande = a1 - a0 > Math.PI ? 1 : 0
    const meio = (a0 + a1) / 2
    return (
      <g key={g.rotulo}>
        <path d={`M${C},${C} L${x0},${y0} A${R},${R} 0 ${grande} 1 ${x1},${y1} Z`} fill={g.cor} stroke="var(--cartao)" strokeWidth="2">
          <title>{`${g.rotulo}: ${g.lista.length} (${Math.round(frac * 100)}%)`}</title>
        </path>
        {frac >= 0.06 && (
          <text x={C + R * 0.62 * Math.cos(meio)} y={C + R * 0.62 * Math.sin(meio)} textAnchor="middle" dominantBaseline="central"
            style={{ fill: '#fff', fontWeight: 800, fontSize: 15 }}>{Math.round(frac * 100)}%</text>
        )}
      </g>
    )
  })
  return <svg viewBox="0 0 200 200" width="240" height="240" role="img" aria-label="Gráfico de pizza da avaliação final">{fatias}</svg>
}

function AvaliacaoFinal({ atleticas }) {
  const grupos = CATEGORIAS.map((c) => ({
    ...c, rotulo: c.rotulo || c.chave,
    lista: atleticas.filter((a) => (c.chave === null ? !CATEGORIAS.some((k) => k.chave && k.chave === a.status_comparativa) : a.status_comparativa === c.chave)),
  })).filter((g) => g.chave !== null || g.lista.length > 0)
  const total = atleticas.length
  if (!total) return null
  return (
    <section className="cartao">
      <div className="topo"><h2>Avaliação final</h2><span className="legenda">Atualiza sozinha conforme o Status escolhido na tabela acima.</span></div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center' }}>
        <Pizza grupos={grupos} total={total} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {grupos.map((g) => (
            <div key={g.rotulo} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15 }}>
              <span style={{ width: 14, height: 14, borderRadius: 4, background: g.cor, display: 'inline-block' }} />
              <strong>{g.rotulo}</strong>
              <span className="legenda">{g.lista.length} de {total} ({Math.round((g.lista.length / total) * 100)}%)</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20, marginTop: 24 }}>
        {grupos.map((g) => (
          <div key={g.rotulo}>
            <div style={{ marginBottom: 10 }}><Pill cor={g.pill}>{g.rotulo} · {g.lista.length}</Pill></div>
            {g.lista.length === 0 ? <span className="legenda">Nenhuma</span> : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {g.lista.map((a) => (
                  <li key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Numero n={a.numero} /><span>{a.nome}</span></li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export default function Comparativa() {
  const [atleticas, setAtleticas] = useState([])
  const [ago, setAgo] = useState({}) // atletica_id -> reels postados no relatório Junho–Agosto
  const [resJA, setResJA] = useState({}) // atletica_id -> resultado em Junho–Agosto
  const [resSN, setResSN] = useState({}) // atletica_id -> resultado em Setembro–Novembro
  const [stJA, setStJA] = useState({}) // atletica_id -> stories em Junho–Agosto
  const [stSN, setStSN] = useState({}) // atletica_id -> stories em Setembro–Novembro
  const [reunioes, setReunioes] = useState({}) // atletica_id -> reuniões realizadas entre os dois relatórios
  const [erro, setErro] = useState('')

  async function salvarObs(id, texto) {
    const v = texto.trim() || null
    const atual = atleticas.find((a) => a.id === id)
    if ((atual?.observacao_comparativa ?? null) === v) return
    setAtleticas((l) => l.map((a) => (a.id === id ? { ...a, observacao_comparativa: v } : a)))
    const { error } = await supabase.from('atleticas').update({ observacao_comparativa: v }).eq('id', id)
    if (error) setErro(error.message)
  }

  async function mudarStatus(id, valor) {
    const v = valor || null
    setAtleticas((l) => l.map((a) => (a.id === id ? { ...a, status_comparativa: v } : a)))
    const { error } = await supabase.from('atleticas').update({ status_comparativa: v }).eq('id', id)
    if (error) setErro(error.message)
  }
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    (async () => {
      const [at, av, re] = await Promise.all([
        supabase.from('atleticas').select('id,numero,nome,cidade,estado,inicio_contrato,fim_contrato,reels_por_ano,reels_postados,status_comparativa,observacao_comparativa').order('numero'),
        supabase.from('avaliacoes').select('periodo,atletica_id,geral_realizados,resultado,stories'),
        // Reuniões realizadas de 22/09 (reunião da Zumbizeira) até o 2º relatório (14/12)
        supabase.from('reunioes').select('atletica_id,tipo,data,pauta').eq('status', 'realizada')
          .gte('data', '2026-09-22T00:00:00-03:00').lte('data', '2026-12-14T23:59:59-03:00').order('data'),
      ])
      const porAtl = {}
      for (const r of re.data ?? []) (porAtl[r.atletica_id] ??= []).push(r)
      setReunioes(porAtl)
      const mapa = (p) => Object.fromEntries((av.data ?? []).filter((r) => r.periodo === p).map((r) => [r.atletica_id, r.geral_realizados]))
      setAtleticas(at.data ?? [])
      setAgo(mapa('Junho–Agosto 2026'))
      const res = (p) => Object.fromEntries((av.data ?? []).filter((r) => r.periodo === p).map((r) => [r.atletica_id, r.resultado]))
      setResJA(res('Junho–Agosto 2026'))
      setResSN(res('Setembro–Novembro 2026'))
      const st = (p) => Object.fromEntries((av.data ?? []).filter((r) => r.periodo === p).map((r) => [r.atletica_id, r.stories]))
      setStJA(st('Junho–Agosto 2026'))
      setStSN(st('Setembro–Novembro 2026'))
      setErro(at.error?.message || av.error?.message || re.error?.message || '')
      setCarregando(false)
    })()
  }, [])

  if (carregando) return <p className="legenda">Carregando…</p>

  return (
    <>
      <header className="topo">
        <div>
          <p className="legenda">Comparação entre os dois relatórios de acompanhamento do semestre</p>
          <h1>Análise comparativa 2026/2</h1>
        </div>
      </header>

      <section className="cartao" style={{ gap: 12 }}>
        <h2>Objetivo</h2>
        <p style={{ margin: 0, lineHeight: 1.6, maxWidth: 900 }}>
          Comparar o desempenho de cada atlética entre os dois relatórios do semestre: quantos reels postou no período, se cumpriu
          o combinado e como evoluiu a regularidade dos stories. Assim fica claro quem melhorou, quem se manteve e quem piorou,
          e onde concentrar o acompanhamento no próximo período.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          <div style={{ background: 'var(--fundo)', borderRadius: 12, padding: '12px 16px' }}>
            <span className="legenda" style={{ fontSize: 13 }}>1º relatório · Junho–Agosto</span>
            <div style={{ fontFamily: 'var(--fonte-titulo)', fontWeight: 700, fontSize: 20 }}>23 de setembro de 2026</div>
          </div>
          <div style={{ background: 'var(--fundo)', borderRadius: 12, padding: '12px 16px' }}>
            <span className="legenda" style={{ fontSize: 13 }}>2º relatório · Setembro–Novembro</span>
            <div style={{ fontFamily: 'var(--fonte-titulo)', fontWeight: 700, fontSize: 20 }}>14 de dezembro de 2026</div>
          </div>
        </div>
      </section>

      {erro && <p className="erro">Erro ao carregar: {erro}</p>}

      <section className="cartao">
        <div className="topo">
          <h2>Atléticas ({atleticas.length})</h2>
          <span className="legenda">Reels em Agosto: total do relatório Junho–Agosto. Reels total: total postado hoje (painel). Reels período: total − agosto. Reels pelo contrato: meta de hoje, igual ao painel. Status e Observação: editáveis, só desta análise (salvam ao sair do campo).</span>
        </div>
        <div className="tabela-box">
          <table style={{ minWidth: 2350 }}>
            <thead><tr><th>Atlética</th><th>Reels em Agosto</th><th>Reels total</th><th>Reels período</th><th>Reels pelo contrato</th><th>Resultados Junho–Agosto</th><th>Resultados Setembro–Novembro</th><th>Stories Junho–Agosto</th><th>Stories Setembro–Novembro</th><th>Contrato</th><th>Tempo desde o início</th><th>Tempo para o fim</th><th style={{ minWidth: 150 }}>Quantidade de semanas</th><th>Reuniões desde 22/09</th><th>Status</th><th>Observação</th></tr></thead>
            <tbody>
              {atleticas.map((a) => {
                const sem = semanasParceria(a)
                const meses = mesesParceria(a.inicio_contrato, a.fim_contrato)
                return (
                  <tr key={a.id}>
                    <td style={{ verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Numero n={a.numero} />
                        <strong>{a.nome}</strong>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}><Reels n={ago[a.id]} temRelatorio={a.id in ago} /></td>
                    <td style={{ textAlign: 'center' }}>{a.reels_postados === null ? <Vazio /> : <strong style={{ fontSize: 16 }}>{a.reels_postados}</strong>}</td>
                    <td style={{ textAlign: 'center' }}>
                      {(() => {
                        if (a.reels_postados === null) return <Vazio />
                        // Atlética que não estava no relatório de agosto: tudo que postou é do período.
                        const antigo = a.id in ago ? (ago[a.id] ?? 0) : 0
                        const p = a.reels_postados - antigo
                        return <strong style={{ fontSize: 16, color: p > 0 ? 'var(--verde-texto)' : p < 0 ? 'var(--vermelho-escuro)' : 'var(--grafite)' }}>{p > 0 ? `+${p}` : p}</strong>
                      })()}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {(() => { const d = reelsDevidos(a); return d === null ? <Vazio /> : <strong style={{ fontSize: 16 }}>{d}</strong> })()}
                      {a.reels_por_ano && <div style={{ marginTop: 4 }}><Pill cor="amarelo">Regra própria: {a.reels_por_ano}/ano</Pill></div>}
                    </td>
                    <td><Resultado r={resJA[a.id]} tem={a.id in resJA} /></td>
                    <td><Resultado r={resSN[a.id]} tem={a.id in resSN} antes={resJA[a.id] ?? null} /></td>
                    <td><Stories v={stJA[a.id]} tem={a.id in stJA} /></td>
                    <td><Stories v={stSN[a.id]} tem={a.id in stSN} antes={stJA[a.id] ?? null} /></td>
                    <td style={{ fontSize: 13, color: 'var(--texto-suave)', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
                      {a.inicio_contrato || a.fim_contrato ? (
                        <>
                          <div>Início: {fmtData(a.inicio_contrato)}</div>
                          <div>Fim: {fmtData(a.fim_contrato)}</div>
                          {meses !== null && <div>Parceria de {meses} {meses === 1 ? 'mês' : 'meses'}</div>}
                        </>
                      ) : '—'}
                    </td>
                    <td><Tempo t={tempoDesdeInicio(a.inicio_contrato)} /></td>
                    <td><Tempo t={tempoParaFim(a.fim_contrato)} /></td>
                    <td style={{ textAlign: 'center', fontWeight: 700, fontSize: 15, minWidth: 150, whiteSpace: 'nowrap' }}>{sem === null ? '—' : `${sem} ${sem === 1 ? 'semana' : 'semanas'}`}</td>
                    <td style={{ minWidth: 340, maxWidth: 460 }}>
                      {(reunioes[a.id] ?? []).length === 0 ? <Vazio /> : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {reunioes[a.id].map((r, i) => (
                            <div key={i} style={{ fontSize: 13, lineHeight: 1.5 }}>
                              <strong>{fmtData(r.data)} · {TIPOS[r.tipo]?.rotulo}</strong>
                              <div style={{ whiteSpace: 'pre-line' }}>{r.pauta || <span className="legenda">Sem resumo</span>}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td style={{ verticalAlign: 'middle' }}>
                      <label className="sr-only" htmlFor={'stc' + a.id}>Status de {a.nome}</label>
                      <select id={'stc' + a.id} value={a.status_comparativa || ''} onChange={(e) => mudarStatus(a.id, e.target.value)}
                        style={{ minHeight: 36, borderRadius: 999, padding: '0 10px', fontWeight: 700, border: '1px solid var(--borda-campo)', ...(STATUS_COMP[a.status_comparativa] || {}) }}>
                        <option value="">—</option>
                        {Object.keys(STATUS_COMP).map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </td>
                    <td style={{ minWidth: 320 }}>
                      <label className="sr-only" htmlFor={'obs' + a.id}>Observação de {a.nome}</label>
                      <textarea id={'obs' + a.id} key={a.observacao_comparativa ?? ''} defaultValue={a.observacao_comparativa ?? ''}
                        onBlur={(e) => salvarObs(a.id, e.target.value)} rows={5} placeholder="Escreva uma observação"
                        style={{ width: '100%', minWidth: 300, fontSize: 13, lineHeight: 1.5, padding: 8, borderRadius: 8, border: '1px solid var(--borda-campo)', background: 'var(--cartao)', color: 'inherit', resize: 'vertical', fontFamily: 'inherit' }} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
      <AvaliacaoFinal atleticas={atleticas} />
    </>
  )
}
