import { useState } from 'react'
import { aplicarLetra, lerLetra, TAMANHOS, type TamanhoLetra } from '../lib/letra'

/** Três botões grandes para escolher o tamanho da letra */
export default function SeletorLetra() {
  const [letra, setLetra] = useState<TamanhoLetra>(lerLetra())
  return (
    <div className="painel-letra" role="group" aria-label="Tamanho da letra">
      <span>Tamanho da letra:</span>
      <div>
        {TAMANHOS.map((t) => (
          <button
            key={t.id}
            className={letra === t.id ? `letra-opcao letra-${t.id} ativo` : `letra-opcao letra-${t.id}`}
            onClick={() => {
              aplicarLetra(t.id)
              setLetra(t.id)
            }}
            aria-pressed={letra === t.id}
          >
            {t.nome}
          </button>
        ))}
      </div>
    </div>
  )
}
