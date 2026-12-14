import { CULTOS } from '../config'

export const DIAS_SEMANA = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']

export function horaBonita(hora: string): string {
  const [h, m] = hora.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}

/** O próximo culto a partir de agora ("Hoje, 18h", "Amanhã, 9h", "Quarta-feira, 19h30").
 *  Um culto que começou há menos de 1 hora ainda conta como "hoje". */
export function proximoCulto(): { nome: string; quando: string } | null {
  const agora = new Date()
  const minutoDaSemana = agora.getDay() * 1440 + agora.getHours() * 60 + agora.getMinutes()
  let melhor: { nome: string; dia: number; hora: string; falta: number } | null = null
  for (const c of CULTOS) {
    const [h, m] = c.hora.split(':').map(Number)
    let falta = c.dia * 1440 + h * 60 + m - minutoDaSemana
    if (falta < -60) falta += 7 * 1440
    if (!melhor || falta < melhor.falta) melhor = { ...c, falta }
  }
  if (!melhor) return null
  const dias = (melhor.dia - agora.getDay() + 7) % 7
  const dia = dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : DIAS_SEMANA[melhor.dia]
  return { nome: melhor.nome, quando: `${dia}, ${horaBonita(melhor.hora)}` }
}

export function linkComoChegar(endereco: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco.replace('—', ','))}`
}
