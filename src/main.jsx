import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Layout from './components/Layout'
import Login from './pages/Login'
import Painel from './pages/Painel'
import Reunioes from './pages/Reunioes'
import Atletica from './pages/Atletica'
import Realizadas from './pages/Realizadas'
import Mensagens from './pages/Mensagens'
import Manual from './pages/Manual'
import Links from './pages/Links'
import Importar from './pages/Importar'
import NovaAtletica from './pages/NovaAtletica'
import Avaliacao from './pages/Avaliacao'
import Comparativa from './pages/Comparativa'
import './theme.css'
import { aplicarTema, temaSalvo } from './lib/tema'
import { registrarServiceWorker } from './lib/notificacoes'

aplicarTema(temaSalvo()) // aplica antes de desenhar a tela, também no login
registrarServiceWorker() // necessário para receber notificações

// Quando aberto pelo ícone da tela inicial, o celular pode reabrir na última página visitada
// (ou usar o endereço salvo na hora de instalar). Ao abrir o app, sempre começa no painel.
const ehAppInstalado =
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

function useComecarNoPainel(logado) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!logado || !ehAppInstalado) return
    let jaAbriu = false
    try { jaAbriu = sessionStorage.getItem('app-aberto') === '1'; sessionStorage.setItem('app-aberto', '1') } catch { /* sem storage */ }
    if (!jaAbriu && pathname !== '/') navigate('/', { replace: true })
  }, [logado]) // eslint-disable-line react-hooks/exhaustive-deps
}

function voltarAoPainelAoRetomar(navigate) {
  // App reaberto depois de ficar em segundo plano por muito tempo também volta ao painel
  let saiuEm = 0
  const aoMudar = () => {
    if (document.visibilityState === 'hidden') saiuEm = Date.now()
    else if (saiuEm && Date.now() - saiuEm > 30 * 60 * 1000 && window.location.pathname !== '/') navigate('/', { replace: true })
  }
  document.addEventListener('visibilitychange', aoMudar)
  return () => document.removeEventListener('visibilitychange', aoMudar)
}

function App() {
  const [sessao, setSessao] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const navigate = useNavigate()
  useComecarNoPainel(!!sessao)
  useEffect(() => (ehAppInstalado ? voltarAoPainelAoRetomar(navigate) : undefined), [navigate])

  if (sessao === undefined) return null
  if (!sessao) return <Login />

  return (
    <Routes>
      <Route element={<Layout usuario={sessao.user} />}>
        <Route index element={<Painel usuario={sessao.user} />} />
        <Route path="reunioes" element={<Reunioes modo="futuras" />} />
        <Route path="sugeridas" element={<Reunioes modo="sugeridas" />} />
        <Route path="atletica/:id" element={<Atletica />} />
        <Route path="realizadas" element={<Realizadas />} />
        <Route path="mensagens" element={<Mensagens usuario={sessao.user} />} />
        <Route path="manual" element={<Manual />} />
        <Route path="links" element={<Links />} />
        <Route path="importar" element={<Importar />} />
        <Route path="nova" element={<NovaAtletica />} />
        <Route path="avaliacao-junho-agosto" element={<Avaliacao key="ja" periodo="Junho–Agosto 2026" titulo="Avaliação Junho–Agosto" />} />
        <Route path="analise-comparativa-2026-2" element={<Comparativa />} />
        <Route path="avaliacao-setembro-novembro" element={<Avaliacao key="sn" periodo="Setembro–Novembro 2026" titulo="Avaliação Setembro–Novembro" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)
