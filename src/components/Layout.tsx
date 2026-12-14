import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function Layout() {
  const { perfil, sair } = useAuth()
  return (
    <div className="app">
      <header className="topo">
        <div className="topo-marca">
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={36} height={36} />
          <div>
            <strong>Recomeçar Digital</strong>
            <span>{perfil?.nome || perfil?.email}</span>
          </div>
        </div>
        <button className="link claro" onClick={sair}>
          Sair
        </button>
      </header>
      <nav className="abas">
        <NavLink to="/" end>
          Visitantes
        </NavLink>
        <NavLink to="/qrcode">QR Code</NavLink>
        {perfil?.papel === 'admin' && <NavLink to="/equipe">Equipe</NavLink>}
      </nav>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
