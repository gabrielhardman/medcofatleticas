import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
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
import './theme.css'
import { aplicarTema, temaSalvo } from './lib/tema'

aplicarTema(temaSalvo()) // aplica antes de desenhar a tela, também no login

function App() {
  const [sessao, setSessao] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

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
