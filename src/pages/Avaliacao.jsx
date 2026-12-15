import { Fragment, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STORIES_COR, fmtData, mesesParceria } from '../lib/regras'
import { Numero, Pill } from '../components/ui'

// Vitrine de relatório (somente leitura). Cada linha é uma "foto" guardada na tabela "avaliacoes":
// não lê nem altera a tabela principal de atléticas, nem se liga a nenhuma outra aba.

const RESULTADO_COR = { 'Cumpriu': 'verde', 'Cumpriu parcialmente': 'amarelo', 'Não cumpriu': 'vermelho', 'Nova': 'azul' }

export default function Avaliacao({ periodo, titulo }) {
  const [linhas, setLinhas] = useState([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    (async () => {
      setCarregando(true)
      const av = await supabase.from('avaliacoes').select('*').eq('periodo', periodo).order('ordem')
      setErro(av.error?.message || '')
      setLinhas(av.data ?? [])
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
        </div>
        <div className="tabela-box">
          <table>
            <thead><tr><th>Atlética</th><th>Reels</th><th style={{ width: '1%', whiteSpace: 'nowrap' }}>Resultado</th><th>Stories</th><th>Contrato</th></tr></thead>
            <tbody>
              {linhas.map((l) => {
                const a = l // a "foto" já traz número, cidade e datas do contrato
                const meses = mesesParceria(a.inicio_contrato, a.fim_contrato)
                return (
                  <Fragment key={l.id}>
                    <tr>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Numero n={a.numero} />
                          <strong>{l.nome}</strong>
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong style={{ fontSize: 15 }}>{l.geral_esperados === null && l.geral_realizados === null ? '—' : `${l.geral_realizados ?? 0}/${l.geral_esperados ?? '?'}`}</strong>
                      </td>
                      <td style={{ width: '1%', whiteSpace: 'nowrap' }}>{l.resultado ? <Pill cor={RESULTADO_COR[l.resultado]}>{l.resultado}</Pill> : '—'}</td>
                      <td>{l.stories ? <Pill cor={STORIES_COR[l.stories]}>{l.stories}</Pill> : <span className="legenda">Sem avaliação</span>}</td>
                      <td style={{ fontSize: 13, color: 'var(--texto-suave)', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
                        <div>Início: {fmtData(a.inicio_contrato)}</div>
                        <div>Fim: {fmtData(a.fim_contrato)}</div>
                        {meses !== null && <div>Parceria de {meses} {meses === 1 ? 'mês' : 'meses'}</div>}
                      </td>
                    </tr>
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
