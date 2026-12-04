import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Icone } from '../components/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(e) {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) setErro('E-mail ou senha incorretos.')
    setEnviando(false)
  }

  return (
    <div className="login">
      <section className="login-marca">
        <div className="marca" style={{ padding: 0, fontSize: 40 }}>
          <img src="/medcof-icon.png" alt="" style={{ width: 56, height: 56, borderRadius: 14 }} />medcof
        </div>
        <div>
          <h1>Gestão de Atléticas</h1>
          <p>Acompanhe stories e reels das atléticas parceiras, veja contratos perto do fim e agende reuniões sem planilha.</p>
        </div>
        <div style={{ fontFamily: 'var(--fonte-titulo)', fontWeight: 600, color: '#FFE3E4' }}>a medicina merece o melhor</div>
      </section>

      <div className="login-form-box">
        <form onSubmit={entrar}>
          <div>
            <h2 style={{ fontSize: 28 }}>Entrar</h2>
            <p className="legenda">Use o e-mail cadastrado pela equipe.</p>
          </div>
          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="senha">Senha</label>
            <input id="senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn" style={{ minHeight: 52 }} disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
          <div className="aviso" style={{ background: 'var(--fundo)', fontSize: 13, color: 'var(--texto-suave)' }}>
            <Icone nome="cadeado" tamanho={18} />
            <span>Acesso restrito à equipe Medcof. Os dados das atléticas são confidenciais.</span>
          </div>
        </form>
      </div>
    </div>
  )
}
