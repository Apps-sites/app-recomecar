import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Moldura das telas públicas: faixa verde com "Voltar" grande e o título */
export default function Publica({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="publica">
      <header className="publica-topo">
        <Link to="/" className="publica-voltar">
          <span aria-hidden="true">←</span> Início
        </Link>
        <h1>{titulo}</h1>
      </header>
      <main className="publica-conteudo">{children}</main>
    </div>
  )
}
