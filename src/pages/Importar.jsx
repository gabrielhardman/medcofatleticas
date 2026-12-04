import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { lerArquivo, linhaParaAtletica } from '../lib/importarNotion'
import { fmtData } from '../lib/regras'

export default function Importar() {
  const nav = useNavigate()
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function escolher(e) {
    const arq = e.target.files?.[0]
    if (!arq) return
    setErro(''); setLista(null)
    try {
      const linhas = await lerArquivo(arq)
      const atleticas = linhas.map(linhaParaAtletica).filter((a) => a && a.nome && !/^sem t[ií]tulo$/i.test(a.nome))
      if (!atleticas.length) throw new Error('Não encontrei atléticas nesse arquivo. Confira se é a exportação do banco de dados do Notion.')
      setLista(atleticas)
    } catch (err) {
      setErro(err.message)
    }
  }

  async function importar() {
    setSalvando(true)
    const { error } = await supabase.from('atleticas').insert(lista)
    setSalvando(false)
    if (error) setErro('Não foi possível importar: ' + error.message)
    else nav('/')
  }

  return (
    <>
      <Link to="/" style={{ fontWeight: 700, fontSize: 14 }}>← Voltar ao painel</Link>
      <header className="topo">
        <div>
          <h1>Importar do Notion</h1>
          <p className="legenda">Traga de uma vez as atléticas do seu banco de dados "Minhas atléticas".</p>
        </div>
      </header>

      <section className="cartao">
        <h2>1. Exporte do Notion</h2>
        <ol style={{ margin: 0, paddingLeft: 22, lineHeight: 1.7 }}>
          <li>Abra o seu banco de dados de atléticas no Notion.</li>
          <li>Clique em <strong>•••</strong> (canto superior direito) → <strong>Exportar</strong>.</li>
          <li>Formato <strong>Markdown &amp; CSV</strong> → <strong>Exportar</strong>. O Notion baixa um arquivo <strong>.zip</strong>.</li>
        </ol>
      </section>

      <section className="cartao">
        <h2>2. Envie o arquivo aqui</h2>
        <label htmlFor="arquivo" className="legenda">Pode ser o .zip inteiro ou o .csv de dentro dele.</label>
        <input id="arquivo" type="file" accept=".zip,.csv" onChange={escolher}
          style={{ padding: 12, border: '2px dashed var(--borda-campo)', borderRadius: 12, background: 'var(--fundo)' }} />
        {erro && <p className="erro">{erro}</p>}
      </section>

      {lista && (
        <section className="cartao">
          <div className="topo">
            <h2>3. Confira e importe</h2>
            <button className="btn" onClick={importar} disabled={salvando}>
              {salvando ? 'Importando…' : `Importar ${lista.length} atléticas`}
            </button>
          </div>
          <p className="legenda">CPF/CNPJ e valores recebidos não são importados. Tudo pode ser ajustado depois na ficha de cada atlética.</p>
          <div className="tabela-box">
            <table style={{ minWidth: 700 }}>
              <thead><tr><th>Nº</th><th>Atlética</th><th>Cidade</th><th>Início</th><th>Fim</th><th>Reels</th><th>Stories</th></tr></thead>
              <tbody>
                {lista.map((a, i) => (
                  <tr key={i}>
                    <td>{a.numero}</td>
                    <td><strong>{a.nome}</strong></td>
                    <td>{a.cidade ? `${a.cidade}/${a.estado ?? ''}` : '—'}</td>
                    <td>{fmtData(a.inicio_contrato)}</td>
                    <td>{fmtData(a.fim_contrato)}</td>
                    <td>{a.reels_postados ?? '—'}</td>
                    <td>{a.stories ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
