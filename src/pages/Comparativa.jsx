import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fmtData, mesesParceria, semanasParceria, tempoDesdeInicio, tempoParaFim } from '../lib/regras'
import { Numero } from '../components/ui'

// Análise comparativa 2026/2 — primeira versão: mesmas colunas do painel, só com as
// informações fixas das atléticas. As colunas de comparação ainda serão definidas.
function Tempo({ t }) {
  if (!t) return <span className="legenda">—</span>
  return <strong style={{ fontSize: 15, whiteSpace: 'nowrap', color: t.futuro || t.encerrado ? 'var(--texto-suave)' : 'var(--grafite)' }}>{t.texto}</strong>
}

const Vazio = () => <span className="legenda">—</span>

export default function Comparativa() {
  const [atleticas, setAtleticas] = useState([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    supabase.from('atleticas').select('id,numero,nome,cidade,estado,inicio_contrato,fim_contrato').order('numero')
      .then(({ data, error }) => { setAtleticas(data ?? []); setErro(error?.message || ''); setCarregando(false) })
  }, [])

  if (carregando) return <p className="legenda">Carregando…</p>

  return (
    <>
      <header className="topo">
        <div>
          <p className="legenda">Em construção · por enquanto só as informações fixas de cada atlética</p>
          <h1>Análise comparativa 2026/2</h1>
        </div>
      </header>

      {erro && <p className="erro">Erro ao carregar: {erro}</p>}

      <section className="cartao">
        <div className="topo">
          <h2>Atléticas ({atleticas.length})</h2>
          <span className="legenda">Reels, Resultado, Stories e Status ficam em branco até definirmos a comparação.</span>
        </div>
        <div className="tabela-box">
          <table>
            <thead><tr><th>Atlética</th><th>Reels</th><th>Resultado</th><th>Stories</th><th>Quantidade de semanas</th><th>Tempo desde o início</th><th>Tempo para o fim</th><th>Contrato</th><th>Cidade</th><th>Status</th></tr></thead>
            <tbody>
              {atleticas.map((a) => {
                const sem = semanasParceria(a)
                const meses = mesesParceria(a.inicio_contrato, a.fim_contrato)
                return (
                  <tr key={a.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Numero n={a.numero} />
                        <strong>{a.nome}</strong>
                      </div>
                    </td>
                    <td><Vazio /></td>
                    <td><Vazio /></td>
                    <td><Vazio /></td>
                    <td style={{ textAlign: 'center', fontWeight: 700, fontSize: 15 }}>{sem === null ? '—' : `${sem} ${sem === 1 ? 'semana' : 'semanas'}`}</td>
                    <td><Tempo t={tempoDesdeInicio(a.inicio_contrato)} /></td>
                    <td><Tempo t={tempoParaFim(a.fim_contrato)} /></td>
                    <td style={{ fontSize: 13, color: 'var(--texto-suave)', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
                      {a.inicio_contrato || a.fim_contrato ? (
                        <>
                          <div>Início: {fmtData(a.inicio_contrato)}</div>
                          <div>Fim: {fmtData(a.fim_contrato)}</div>
                          {meses !== null && <div>Parceria de {meses} {meses === 1 ? 'mês' : 'meses'}</div>}
                        </>
                      ) : '—'}
                    </td>
                    <td>{a.cidade ? `${a.cidade}/${a.estado}` : '—'}</td>
                    <td><Vazio /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
