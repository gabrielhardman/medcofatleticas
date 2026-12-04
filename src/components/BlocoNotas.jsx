import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Observações da atlética = bloco de pendências (gera a bolinha amarela no painel). Salva sozinho ao sair da caixa (ou no botão).
export default function BlocoNotas({ atletica, onSalvo }) {
  const [texto, setTexto] = useState(atletica.observacoes ?? '')
  const [estado, setEstado] = useState('') // '', 'salvando', 'salvo', 'erro'
  useEffect(() => { setTexto(atletica.observacoes ?? '') }, [atletica.id, atletica.observacoes])

  const mudou = (texto ?? '') !== (atletica.observacoes ?? '')

  async function salvar() {
    if (!mudou) return
    setEstado('salvando')
    const valor = texto.trim() ? texto : null
    const { error } = await supabase.from('atleticas').update({ observacoes: valor, atualizado_em: new Date() }).eq('id', atletica.id)
    setEstado(error ? 'erro' : 'salvo')
    if (!error) { onSalvo?.(valor); setTimeout(() => setEstado(''), 1500) }
  }

  async function limpar() {
    if (!window.confirm('Apagar todas as pendências desta atlética?')) return
    setTexto('')
    await supabase.from('atleticas').update({ observacoes: null, atualizado_em: new Date() }).eq('id', atletica.id)
    onSalvo?.(null)
  }

  const temPendencia = !!(atletica.observacoes && atletica.observacoes.trim())

  return (
    <section className="cartao" style={{ background: 'var(--aviso-amarelo)' }}>
      <div className="topo">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: '50%', background: temPendencia ? '#E0A100' : 'var(--borda-campo)' }} />
          Observações · pendências
        </h2>
        <span className="legenda" style={{ fontSize: 13 }}>
          {estado === 'salvando' ? 'Salvando…' : estado === 'salvo' ? 'Salvo ✓' : estado === 'erro' ? 'Erro ao salvar' : temPendencia ? 'Esta atlética aparece com bolinha amarela no painel' : 'Sem pendências'}
        </span>
      </div>
      <label htmlFor={'notas' + atletica.id} className="sr-only">Pendências de {atletica.nome}</label>
      <textarea id={'notas' + atletica.id} rows="5" value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={salvar}
        placeholder={'Ex.:\n- aprovar vídeo do interturmas\n- mandar mensagem sobre a descrição do grupo'}
        style={{ width: '100%', border: '1px solid var(--borda-campo)', borderRadius: 12, padding: '10px 12px', background: 'var(--cartao)', lineHeight: 1.55, resize: 'vertical' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button className="btn" onClick={salvar} disabled={!mudou}>Salvar</button>
        {temPendencia && <button className="chip" onClick={limpar}>Tudo resolvido (limpar)</button>}
      </div>
    </section>
  )
}
