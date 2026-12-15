import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { aplicarTema, temaSalvo } from '../lib/tema'
import { Icone } from './ui'
import MenuNotificacoes from './MenuNotificacoes'

export default function Layout({ usuario }) {
  const [tema, setTema] = useState(temaSalvo())
  const [editandoNome, setEditandoNome] = useState(false)
  const nomeAtual = usuario?.user_metadata?.nome || ''
  const [nome, setNome] = useState(nomeAtual)
  const [msg, setMsg] = useState('')
  const [editandoSenha, setEditandoSenha] = useState(false)
  const [senha, setSenha] = useState('')
  const [senha2, setSenha2] = useState('')
  const [msgSenha, setMsgSenha] = useState('')

  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  const local = useLocation()

  useEffect(() => { aplicarTema(tema) }, [tema])
  // fecha o menu ao trocar de página
  useEffect(() => { setAberto(false) }, [local.pathname])
  // fecha ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!aberto) return
    const fora = (e) => { if (caixa.current && !caixa.current.contains(e.target)) setAberto(false) }
    const esc = (e) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])
  useEffect(() => { setNome(nomeAtual) }, [nomeAtual])

  async function salvarNome(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ data: { nome: nome.trim() } })
    setMsg(error ? 'Não foi possível salvar.' : '')
    if (!error) setEditandoNome(false)
  }

  async function salvarSenha(e) {
    e.preventDefault()
    if (senha.length < 6) { setMsgSenha('A senha precisa ter pelo menos 6 caracteres.'); return }
    if (senha !== senha2) { setMsgSenha('As duas senhas não são iguais.'); return }
    const { error } = await supabase.auth.updateUser({ password: senha })
    if (error) {
      setMsgSenha(/different/i.test(error.message) ? 'A nova senha precisa ser diferente da atual.' : 'Não foi possível alterar: ' + error.message)
      return
    }
    setSenha(''); setSenha2(''); setEditandoSenha(false)
    setMsgSenha('Senha alterada ✓')
    setTimeout(() => setMsgSenha(''), 3000)
  }

  return (
    <div className="app">
      <header className="cabecalho-site">
        <Link to="/" className="marca"><img src="/medcof-icon.png" alt="" />medcof</Link>
        <div className="menu-caixa" ref={caixa}>
          <button className="menu-botao" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-controls="menu-suspenso">
            <Icone nome={aberto ? 'fechar' : 'menu'} />Menu
          </button>
          {aberto && (
      <div className="menu" id="menu-suspenso">
        <nav aria-label="Menu principal">
          <NavLink to="/" end><Icone nome="painel" />Painel</NavLink>
          <NavLink to="/avaliacao-junho-agosto"><Icone nome="check" />Avaliação Junho–Agosto</NavLink>
          <NavLink to="/avaliacao-setembro-novembro"><Icone nome="check" />Avaliação Setembro–Novembro</NavLink>
          <NavLink to="/analise-comparativa-2026-2"><Icone nome="painel" />Análise comparativa 2026/2</NavLink>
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

          {editandoSenha ? (
            <form onSubmit={salvarSenha} className="campo" style={{ padding: '0 8px' }}>
              <label htmlFor="nova-senha">Nova senha</label>
              <input id="nova-senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus />
              <label htmlFor="nova-senha2">Repita a nova senha</label>
              <input id="nova-senha2" type="password" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} />
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" style={{ minHeight: 40, padding: '0 14px' }}>Salvar</button>
                <button type="button" className="chip" onClick={() => { setEditandoSenha(false); setSenha(''); setSenha2(''); setMsgSenha('') }}>Cancelar</button>
              </div>
              {msgSenha && <p className="erro">{msgSenha}</p>}
            </form>
          ) : (
            <button className="sair" onClick={() => { setEditandoSenha(true); setMsgSenha('') }}>
              <Icone nome="cadeado" />
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                Alterar senha
                {msgSenha && <span style={{ fontSize: 12, color: 'var(--verde-texto)' }}>{msgSenha}</span>}
              </span>
            </button>
          )}

          <button className="sair" onClick={() => setTema(tema === 'escuro' ? 'claro' : 'escuro')} aria-pressed={tema === 'escuro'}>
            <Icone nome={tema === 'escuro' ? 'sol' : 'lua'} />
            {tema === 'escuro' ? 'Modo claro' : 'Modo noturno'}
          </button>

          <MenuNotificacoes />

          <button className="sair" onClick={() => supabase.auth.signOut()}><Icone nome="sair" />Sair</button>
        </div>
      </div>
          )}
        </div>
      </header>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
