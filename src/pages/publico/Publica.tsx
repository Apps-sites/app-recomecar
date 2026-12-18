import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'

/** Moldura das telas públicas e do membro: topo verde da igreja com a pomba, "Voltar" grande e o título */
export default function Publica({
  titulo,
  subtitulo,
  icone,
  children,
}: {
  titulo: string
  subtitulo?: string
  icone?: ReactNode
  children: ReactNode
}) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [titulo])
  return (
    <div className="publica">
      <header className="publica-topo">
        <img className="publica-pomba" src={`${import.meta.env.BASE_URL}icons/icon-512.png`} alt="" aria-hidden="true" />
        <div className="publica-topo-miolo">
          <Link to="/" className="publica-voltar">
            <span aria-hidden="true">←</span> Início
          </Link>
          <div className="publica-titulo">
            {icone && (
              <span className="publica-icone" aria-hidden="true">
                {icone}
              </span>
            )}
            <div>
              <h1>{titulo}</h1>
              {subtitulo && <p>{subtitulo}</p>}
            </div>
          </div>
        </div>
      </header>
      <main className="publica-conteudo">{children}</main>
      <footer className="publica-rodape">
        <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={28} height={28} />
        <span>Igreja Batista Recomeçar</span>
      </footer>
    </div>
  )
}
