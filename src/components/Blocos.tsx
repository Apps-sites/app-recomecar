import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Botão grande, com ícone, título e explicação — fácil de tocar e de ler */
export function Bloco(props: { para: string; icone: string; titulo: string; texto?: ReactNode; destaque?: boolean }) {
  return (
    <Link to={props.para} className={props.destaque ? 'bloco destaque' : 'bloco'}>
      <span className="bloco-icone" aria-hidden="true">
        {props.icone}
      </span>
      <span className="bloco-texto">
        <strong>{props.titulo}</strong>
        {props.texto && <span>{props.texto}</span>}
      </span>
      <span className="bloco-seta" aria-hidden="true">
        ›
      </span>
    </Link>
  )
}

/** Botão "Voltar" grande, no topo de cada tela */
export function Voltar({ para, texto = 'Voltar' }: { para: string; texto?: string }) {
  return (
    <Link to={para} className="voltar">
      <span aria-hidden="true">←</span> {texto}
    </Link>
  )
}

export function Carregando() {
  return <p className="suave centro carregando">Carregando…</p>
}
