import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { TIPOS } from '../lib/regras'

const STATUS_REUNIAO = [
  { v: 'agendada', r: 'Agendada (ainda não realizada)' },
  { v: 'realizada', r: 'Realizada' },
  { v: 'cancelada', r: 'Desagendada / cancelada' },
]

// Data/hora da reunião separadas para os campos do formulário, no horário local.
function partes(iso) {
  if (!iso) return { data: '', hora: '' }
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return { data: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, hora: `${p(d.getHours())}:${p(d.getMinutes())}` }
}

// Formulário para editar qualquer campo de uma reunião.
export default function EditarReuniao({ reuniao, atleticas, onPronto }) {
  const ini = partes(reuniao.data)
  const [f, setF] = useState({
    atletica_id: String(reuniao.atletica_id), tipo: reuniao.tipo, status: reuniao.status,
    data: ini.data, hora: ini.hora, pauta: reuniao.pauta ?? '',
  })
  const [erro, setErro] = useState('')
  const id = reuniao.id

  async function salvar(e) {
    e.preventDefault()
    const data = f.data ? new Date(`${f.data}T${f.hora || '12:00'}`) : null
    const { error } = await supabase.from('reunioes').update({
      atletica_id: Number(f.atletica_id), tipo: f.tipo, status: f.status, data, pauta: f.pauta || null,
    }).eq('id', id)
    if (error) setErro('Não foi possível salvar: ' + error.message)
    else onPronto(true)
  }

  return (
    <form onSubmit={salvar} style={{ background: 'var(--fundo)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div className="campo">
          <label htmlFor={'ea' + id}>Atlética</label>
          <select id={'ea' + id} value={f.atletica_id} onChange={(e) => setF({ ...f, atletica_id: e.target.value })}>
            {atleticas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={'et' + id}>Tipo</label>
          <select id={'et' + id} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>
            {Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t.rotulo}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={'es' + id}>Situação</label>
          <select id={'es' + id} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            {STATUS_REUNIAO.map((s) => <option key={s.v} value={s.v}>{s.r}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={'ed' + id}>Data</label>
          <input id={'ed' + id} type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} />
        </div>
        <div className="campo">
          <label htmlFor={'eh' + id}>Horário</label>
          <input id={'eh' + id} type="time" value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })} />
        </div>
      </div>
      <div className="campo">
        <label htmlFor={'ep' + id}>Pauta / resumo</label>
        <textarea id={'ep' + id} rows="4" value={f.pauta} onChange={(e) => setF({ ...f, pauta: e.target.value })} />
      </div>
      {erro && <p className="erro">{erro}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button className="btn">Salvar alterações</button>
        <button type="button" className="chip" onClick={() => onPronto(false)}>Cancelar edição</button>
      </div>
    </form>
  )
}

// Atalhos de uma linha para mudar a situação da reunião.
export async function mudarSituacao(id, status) {
  return supabase.from('reunioes').update({ status }).eq('id', id)
}
