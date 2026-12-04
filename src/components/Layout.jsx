import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { aplicarTema, temaSalvo } from '../lib/tema'
import { Icone } from './ui'

export default function Layout({ usuario }) {
  const [tema, setTema] = useState(temaSalvo())
  const [editandoNome, setEditandoNome] = useState(false)
  const nomeAtual = usuario?.user_metadata?.nome || ''
  const [nome, setNome] = useState(nomeAtual)
  const [msg, setMsg] = useState('')

  useEffect(() => { aplicarTema(tema) }, [tema])
  useEffect(() => { setNome(nomeAtual) }, [nomeAtual])

  async function salvarNome(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ data: { nome: nome.trim() } })
    setMsg(error ? 'Não foi possível salvar.' : '')
    if (!error) setEditandoNome(false)
  }

  return (
    <div className="app">
      <aside className="menu">
        <div className="marca"><img src="/medcof-icon.png" alt="" />medcof</div>
        <nav aria-label="Menu principal">
          <NavLink to="/" end><Icone nome="painel" />Painel</NavLink>
          <NavLink to="/reunioes"><Icone nome="reunioes" />Reuniões futuras</NavLink>
          <NavLink to="/sugeridas"><Icone nome="alerta" />Reuniões sugeridas</NavLink>
          <NavLink to="/realizadas"><Icone nome="check" />Reuniões realizadas</NavLink>
          <NavLink to="/mensagens"><Icone nome="mensagem" />Mensagens prontas</NavLink>
          <NavLink to="/manual"><Icone nome="livro" />Manual de monitoramento</NavLink>
          <NavLink to="/links"><Icone nome="estrela" />Links importantes</NavLink>
          <a href="https://drive.google.com/file/d/1O0WKAdalR21PwLkrcAxnzmN1kkE0wqEC/view?usp=sharing" target="_blank" rel="noreferrer">
            <Icone nome="link" />Manual parceria <span aria-hidden="true" style={{ marginLeft: 'auto', fontSize: 13 }}>↗</span>
          </a>
        </nav>

        <div className="menu-rodape">
          {editandoNome ? (
            <form onSubmit={salvarNome} className="campo" style={{ padding: '0 8px' }}>
              <label htmlFor="meu-nome">Como quer ser chamado?</label>
              <input id="meu-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome" autoFocus />
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" style={{ minHeight: 40, padding: '0 14px' }}>Salvar</button>
                <button type="button" className="chip" onClick={() => { setEditandoNome(false); setNome(nomeAtual) }}>Cancelar</button>
              </div>
              {msg && <p className="erro">{msg}</p>}
            </form>
          ) : (
            <button className="sair" onClick={() => setEditandoNome(true)}>
              <Icone nome="pessoa" />
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
                <span style={{ fontWeight: 700, color: 'var(--grafite)' }}>{nomeAtual || 'Definir meu nome'}</span>
                <span style={{ fontSize: 12 }}>Editar nome</span>
              </span>
            </button>
          )}

          <button className="sair" onClick={() => setTema(tema === 'escuro' ? 'claro' : 'escuro')} aria-pressed={tema === 'escuro'}>
            <Icone nome={tema === 'escuro' ? 'sol' : 'lua'} />
            {tema === 'escuro' ? 'Modo claro' : 'Modo noturno'}
          </button>

          <button className="sair" onClick={() => supabase.auth.signOut()}><Icone nome="sair" />Sair</button>
        </div>
      </aside>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
