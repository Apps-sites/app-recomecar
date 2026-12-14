import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAcessos, useAuth } from '../lib/auth'
import { aplicarLetra, lerLetra, TAMANHOS, type TamanhoLetra } from '../lib/letra'
import { usePedidosDeAcesso } from '../lib/pedidos'

export default function Layout() {
  const { perfil, pessoa, sair } = useAuth()
  const acessos = useAcessos()
  const pedidos = usePedidosDeAcesso()
  const local = useLocation()
  const [mostrarLetra, setMostrarLetra] = useState(false)
  const [letra, setLetra] = useState<TamanhoLetra>(lerLetra())
  const naEquipe = local.pathname.startsWith('/equipe')

  function escolherLetra(t: TamanhoLetra) {
    aplicarLetra(t)
    setLetra(t)
  }

  return (
    <div className="app">
      <header className="topo">
        <Link to="/" className="topo-marca">
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={40} height={40} />
          <div>
            <strong>Recomeçar Digital</strong>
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

      {mostrarLetra && (
        <div className="painel-letra" role="group" aria-label="Tamanho da letra">
          <span>Tamanho da letra:</span>
          <div>
            {TAMANHOS.map((t) => (
              <button
                key={t.id}
                className={letra === t.id ? `letra-opcao letra-${t.id} ativo` : `letra-opcao letra-${t.id}`}
                onClick={() => escolherLetra(t.id)}
                aria-pressed={letra === t.id}
              >
                {t.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      {acessos.equipe && (
        <nav className="areas" aria-label="Escolher área">
          <Link to="/membro" className={naEquipe ? '' : 'ativo'} aria-current={naEquipe ? undefined : 'page'}>
            <span aria-hidden="true">👤</span> Área do membro
          </Link>
          <Link to="/equipe" className={naEquipe ? 'ativo' : ''} aria-current={naEquipe ? 'page' : undefined}>
            <span aria-hidden="true">👥</span> Área da equipe
            {pedidos > 0 && (
              <span className="contador" aria-label={`${pedidos} aguardando autorização`}>
                {pedidos}
              </span>
            )}
          </Link>
        </nav>
      )}

      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
