import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TIPOS, fmtDataHora } from '../lib/regras'

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const chave = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

// Calendário do mês com um ponto vermelho nos dias que têm reunião marcada.
export default function Calendario({ reunioes, porId }) {
  const hoje = new Date()
  const [mes, setMes] = useState(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
  const [diaSel, setDiaSel] = useState(null)

  const porDia = {}
  for (const r of reunioes) {
    if (r.status !== 'agendada' || !r.data) continue
    ;(porDia[chave(new Date(r.data))] ??= []).push(r)
  }

  const primeiro = new Date(mes.getFullYear(), mes.getMonth(), 1)
  const diasNoMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const celulas = [...Array(primeiro.getDay()).fill(null), ...Array.from({ length: diasNoMes }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1))]

  const titulo = mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const doDia = diaSel ? porDia[chave(diaSel)] ?? [] : []

  const navBtn = { width: 40, height: 40, borderRadius: 10, border: '1px solid var(--borda-campo)', background: 'var(--cartao)', color: 'var(--grafite)', fontSize: 18, fontWeight: 700 }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8, paddingTop: 16, borderTop: '1px solid var(--linha)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button style={navBtn} aria-label="Mês anterior" onClick={() => { setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1)); setDiaSel(null) }}>‹</button>
        <strong style={{ fontFamily: 'var(--fonte-titulo)', fontSize: 17, textTransform: 'capitalize' }}>{titulo}</strong>
        <button style={navBtn} aria-label="Próximo mês" onClick={() => { setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1)); setDiaSel(null) }}>›</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, textAlign: 'center' }}>
        {SEMANA.map((d, i) => <span key={i} className="legenda" style={{ fontSize: 12, fontWeight: 700 }}>{d}</span>)}
        {celulas.map((d, i) => {
          if (!d) return <span key={i} />
          const tem = porDia[chave(d)]
          const ehHoje = chave(d) === chave(hoje)
          const sel = diaSel && chave(d) === chave(diaSel)
          return (
            <button key={i} onClick={() => setDiaSel(tem ? d : null)}
              aria-label={`${d.getDate()}${tem ? `, ${tem.length} reunião(ões)` : ''}`}
              style={{
                position: 'relative', height: 40, borderRadius: 10, border: 'none', fontSize: 14,
                fontWeight: ehHoje || tem ? 700 : 400, cursor: tem ? 'pointer' : 'default',
                background: sel ? 'var(--inverso-fundo)' : ehHoje ? 'var(--vermelho-claro)' : 'transparent',
                color: sel ? 'var(--inverso-texto)' : 'var(--grafite)',
              }}>
              {d.getDate()}
              {tem && <span aria-hidden="true" style={{ position: 'absolute', bottom: 5, left: '50%', transform: 'translateX(-50%)', width: 6, height: 6, borderRadius: '50%', background: sel ? 'var(--inverso-texto)' : 'var(--vermelho)' }} />}
            </button>
          )
        })}
      </div>

      {diaSel ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {doDia.map((r) => (
            <div key={r.id} style={{ fontSize: 14 }}>
              <strong>{fmtDataHora(r.data).split(', ')[1]}</strong> · <Link to={`/atletica/${r.atletica_id}`}>{porId[r.atletica_id]?.nome}</Link>
              <span className="legenda"> · {TIPOS[r.tipo]?.rotulo}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="legenda" style={{ fontSize: 13 }}>Clique num dia com ponto vermelho para ver as reuniões.</p>
      )}
    </div>
  )
}
