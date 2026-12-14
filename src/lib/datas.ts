const DIA = 24 * 60 * 60 * 1000

export function diasDesde(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / DIA)
}

export function quando(iso: string): string {
  const d = new Date(iso)
  const dias = diasDesde(iso)
  const hoje = new Date()
  const mesmoDia = d.toDateString() === hoje.toDateString()
  if (mesmoDia) return 'hoje, ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const ontem = new Date(hoje.getTime() - DIA)
  if (d.toDateString() === ontem.toDateString()) return 'ontem'
  if (dias < 7) return `há ${Math.max(dias, 2)} dias`
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: d.getFullYear() === hoje.getFullYear() ? undefined : 'numeric' })
}

export function dataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

function partes(nascimento: string): [number, number, number] {
  const [a, m, d] = nascimento.split('-').map(Number)
  return [a, m - 1, d]
}

function hojeMeiaNoite(): Date {
  const h = new Date()
  h.setHours(0, 0, 0, 0)
  return h
}

/** Idade hoje, a partir de AAAA-MM-DD */
export function idade(nascimento: string): number {
  const [a, m, d] = partes(nascimento)
  const h = new Date()
  let i = h.getFullYear() - a
  if (h.getMonth() < m || (h.getMonth() === m && h.getDate() < d)) i--
  return i
}

/** Quantos dias faltam para o próximo aniversário (0 = hoje) */
export function diasParaAniversario(nascimento: string): number {
  const [, m, d] = partes(nascimento)
  const h = hojeMeiaNoite()
  let prox = new Date(h.getFullYear(), m, d)
  if (prox < h) prox = new Date(h.getFullYear() + 1, m, d)
  return Math.round((prox.getTime() - h.getTime()) / DIA)
}

/** "hoje", "amanhã", "sexta, 18 de dezembro" */
export function quandoAniversario(nascimento: string): string {
  const dias = diasParaAniversario(nascimento)
  if (dias === 0) return 'hoje'
  if (dias === 1) return 'amanhã'
  const d = new Date(hojeMeiaNoite().getTime() + dias * DIA)
  return `${SEMANA[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`
}

/** "12 de março" */
export function diaEMes(nascimento: string): string {
  const [, m, d] = partes(nascimento)
  return `${d} de ${MESES[m]}`
}

export function nomeDoMes(indice: number): string {
  return MESES[indice]
}

export function mesDoAniversario(nascimento: string): number {
  return partes(nascimento)[1]
}
