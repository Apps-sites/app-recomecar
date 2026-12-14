import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import SeletorLetra from './SeletorLetra'

export default function Layout() {
  const { perfil, pessoa, sair } = useAuth()
  const [mostrarLetra, setMostrarLetra] = useState(false)

  return (
    <div className="app">
      <header className="topo">
        <Link to="/" className="topo-marca">
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={40} height={40} />
          <div>
            <strong>Área da equipe</strong>
            <span>{pessoa?.nome || perfil?.nome || perfil?.email}</span>
          </div>
        </Link>
        <div className="topo-botoes">
          <button
            className={mostrarLetra ? 'topo-botao ativo' : 'topo-botao'}
            onClick={() => setMostrarLetra(!mostrarLetra)}
            aria-expanded={mostrarLetra}
          >
            <span aria-hidden="true">Aa</span> Letra
          </button>
          <button className="topo-botao" onClick={sair}>
            Sair
          </button>
        </div>
      </header>

      {mostrarLetra && <SeletorLetra />}

      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
