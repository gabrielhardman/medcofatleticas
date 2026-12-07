import { useState } from 'react'
import { definirLembrar, lembrarDeMim, supabase } from '../lib/supabase'
import { Icone } from '../components/ui'

export default function Login() {
  const [modo, setModo] = useState('entrar') // 'entrar' | 'criar'
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [lembrar, setLembrar] = useState(lembrarDeMim())

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    setAviso('')
    definirLembrar(lembrar)
    if (modo === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
      if (error) setErro(/confirm/i.test(error.message) ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.' : 'E-mail ou senha incorretos.')
    } else {
      if (senha.length < 6) { setErro('A senha precisa ter pelo menos 6 caracteres.'); setEnviando(false); return }
      const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { data: { nome: nome.trim() } } })
      if (error) setErro(/registered|exists/i.test(error.message) ? 'Já existe uma conta com esse e-mail. Use "Entrar".' : 'Não foi possível criar a conta: ' + error.message)
      else if (!data.session) setAviso('Conta criada! Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, é só entrar.')
    }
    setEnviando(false)
  }

  const aba = (m, rotulo) => (
    <button type="button" className="chip" aria-pressed={modo === m} onClick={() => { setModo(m); setErro(''); setAviso('') }} style={{ flex: 1 }}>{rotulo}</button>
  )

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
        <form onSubmit={enviar}>
          <div role="group" aria-label="Entrar ou criar conta" style={{ display: 'flex', gap: 8 }}>
            {aba('entrar', 'Entrar')}
            {aba('criar', 'Criar conta')}
          </div>
          <div>
            <h2 style={{ fontSize: 28 }}>{modo === 'entrar' ? 'Entrar' : 'Criar conta'}</h2>
            <p className="legenda">{modo === 'entrar' ? 'Use o e-mail e a senha da sua conta.' : 'Cada estagiário tem a própria conta e vê só as próprias atléticas.'}</p>
          </div>
          {modo === 'criar' && (
            <div className="campo">
              <label htmlFor="nome">Seu nome</label>
              <input id="nome" autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>
          )}
          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="senha">Senha{modo === 'criar' ? ' (mínimo 6 caracteres)' : ''}</label>
            <input id="senha" type="password" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} required value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 15, cursor: 'pointer' }}>
            <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} style={{ width: 20, height: 20, accentColor: '#D03B43' }} />
            Lembrar de mim
          </label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          {aviso && <p role="status" style={{ margin: 0, padding: '10px 14px', borderRadius: 12, background: 'var(--verde-fundo)', color: 'var(--verde-texto)', fontWeight: 600 }}>{aviso}</p>}
          <button className="btn" style={{ minHeight: 52 }} disabled={enviando}>
            {enviando ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : 'Criar minha conta'}
          </button>
          <div className="aviso" style={{ background: 'var(--fundo)', fontSize: 13, color: 'var(--texto-suave)' }}>
            <Icone nome="cadeado" tamanho={18} />
            <span>Acesso da equipe Medcof. Os dados das atléticas são confidenciais e cada conta vê apenas as próprias.</span>
          </div>
        </form>
      </div>
    </div>
  )
}
