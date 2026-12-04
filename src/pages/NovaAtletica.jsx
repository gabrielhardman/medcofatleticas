import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

// Cadastro rápido: nome, número e datas. O resto é preenchido depois na ficha.
export default function NovaAtletica() {
  const nav = useNavigate()
  const [f, setF] = useState({ nome: '', numero: '', faculdade: '', cidade: '', estado: '', instagram: '', grupo_whatsapp: '', inicio_contrato: '', fim_contrato: '' })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const campo = (k, rotulo, props = {}) => (
    <div className="campo">
      <label htmlFor={'n-' + k}>{rotulo}</label>
      <input id={'n-' + k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />
    </div>
  )

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    const dados = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : k === 'numero' ? Number(v) : v]))
    const { data, error } = await supabase.from('atleticas').insert({ ...dados, status: 'Agendar reunião' }).select('id').single()
    setSalvando(false)
    if (error) setErro('Não foi possível salvar: ' + error.message)
    else nav(`/atletica/${data.id}`)
  }

  return (
    <>
      <Link to="/" style={{ fontWeight: 700, fontSize: 14 }}>← Voltar ao painel</Link>
      <h1>Nova atlética</h1>
      <form className="cartao" onSubmit={salvar}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {campo('nome', 'Nome da atlética *', { required: true })}
          {campo('numero', 'Número', { type: 'number', min: 1 })}
          {campo('faculdade', 'Faculdade')}
          {campo('cidade', 'Cidade')}
          {campo('estado', 'Estado (UF)')}
          {campo('instagram', 'Instagram (link)')}
          {campo('grupo_whatsapp', 'Grupo do WhatsApp (link)')}
          {campo('inicio_contrato', 'Início do contrato', { type: 'date' })}
          {campo('fim_contrato', 'Fim do contrato', { type: 'date' })}
        </div>
        {erro && <p className="erro">{erro}</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" disabled={salvando}>{salvando ? 'Salvando…' : 'Cadastrar atlética'}</button>
          <Link className="chip" to="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Cancelar</Link>
        </div>
        <p className="legenda">Depois de cadastrar, a ficha abre e você pode completar o resto (integrantes, entregáveis, contato…) em "Editar ficha".</p>
      </form>
    </>
  )
}
