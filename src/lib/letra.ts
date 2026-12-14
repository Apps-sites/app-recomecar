// Tamanho da letra escolhido por cada pessoa (fica salvo no aparelho)
export type TamanhoLetra = 'normal' | 'grande' | 'enorme'

const CHAVE = 'recomecar-letra'

export const TAMANHOS: { id: TamanhoLetra; nome: string }[] = [
  { id: 'normal', nome: 'Normal' },
  { id: 'grande', nome: 'Grande' },
  { id: 'enorme', nome: 'Muito grande' },
]

export function lerLetra(): TamanhoLetra {
  const v = localStorage.getItem(CHAVE)
  return v === 'grande' || v === 'enorme' ? v : 'normal'
}

export function aplicarLetra(t: TamanhoLetra = lerLetra()) {
  document.documentElement.dataset.letra = t
  localStorage.setItem(CHAVE, t)
}
