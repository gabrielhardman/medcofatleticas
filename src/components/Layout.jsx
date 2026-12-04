import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Icone } from './ui'

export default function Layout() {
  return (
    <div className="app">
      <aside className="menu">
        <div className="marca"><img src="/medcof-icon.png" alt="" />medcof</div>
        <nav aria-label="Menu principal">
          <NavLink to="/" end><Icone nome="painel" />Painel</NavLink>
          <NavLink to="/reunioes"><Icone nome="reunioes" />Reuniões futuras</NavLink>
          <NavLink to="/sugeridas"><Icone nome="alerta" />Sugeridas / atrasadas</NavLink>
          <NavLink to="/realizadas"><Icone nome="check" />Reuniões realizadas</NavLink>
        </nav>
        <button className="sair" onClick={() => supabase.auth.signOut()}><Icone nome="sair" />Sair</button>
      </aside>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
