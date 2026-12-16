import { IGREJA, MODO_DEMO } from '../config'

/** Deixa só os números e garante o código do Brasil (55). */
export function numeroWhatsapp(telefone: string): string {
  let n = telefone.replace(/\D/g, '')
  if (n.startsWith('0')) n = n.replace(/^0+/, '')
  if (n.length === 10 || n.length === 11) n = '55' + n
  return n
}

/** Formata para exibição: (31) 99999-9999 */
export function formatarTelefone(telefone: string): string {
  const n = telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`
  if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`
  return telefone
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome
}

export function mensagemBoasVindas(visitante: string, quemEnvia: string): string {
  const eu = primeiroNome(quemEnvia)
  return (
    `Olá, ${primeiroNome(visitante)}! Tudo bem? ` +
    `Aqui é ${eu ? eu + ', ' : ''}da ${IGREJA.nome}. ` +
    `Foi uma alegria ter você conosco! ` +
    `Queremos que você se sinta em casa. Se precisar de oração ou de qualquer ajuda, pode contar com a gente. ` +
    `Deus abençoe sua semana! 💚`
  )
}

export function linkWhatsapp(telefone: string, texto: string): string {
  // Na demonstração os telefones são fictícios: o WhatsApp abre só com a mensagem,
  // para escolher um contato, sem mandar nada para número de ninguém.
  if (MODO_DEMO) return `https://wa.me/?text=${encodeURIComponent(texto)}`
  return `https://wa.me/${numeroWhatsapp(telefone)}?text=${encodeURIComponent(texto)}`
}

export function mensagemParabens(aniversariante: string, quemEnvia: string): string {
  const eu = primeiroNome(quemEnvia)
  return (
    `Feliz aniversário, ${primeiroNome(aniversariante)}! 🎉 ` +
    `Que Deus te abençoe com saúde, paz e muita alegria neste novo ano de vida. ` +
    `Você é muito especial para a nossa igreja! 💚` +
    (eu ? `\n\nCom carinho, ${eu} — ${IGREJA.nome}` : '')
  )
}

export function mensagemQueroServir(lider: string, ministerio: string, eu: string): string {
  return (
    `Olá, ${primeiroNome(lider)}! Aqui é ${primeiroNome(eu) || 'um irmão da igreja'}. ` +
    `Tenho vontade de servir no ministério ${ministerio}. Podemos conversar? 🙏`
  )
}

export function mensagemParaEquipe(pessoa: string, ministerio: string, quemEnvia: string): string {
  return `Olá, ${primeiroNome(pessoa)}! Aqui é ${primeiroNome(quemEnvia)}, do ministério ${ministerio}. `
}

/** Máscara do telefone enquanto digita: (31) 90000-0000 */
export function mascaraTelefone(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}
