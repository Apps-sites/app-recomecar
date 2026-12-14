import { useState, type FormEvent } from 'react'
import logo from '../assets/logo.png'
import { CONSENTIMENTO_VERSAO, IGREJA } from '../config'
import { supabase, traduzErro } from '../lib/supabase'
import { primeiroNome } from '../lib/whatsapp'

const COMO_CONHECEU = [
  'Convite de amigo ou familiar',
  'Instagram ou redes sociais',
  'Passei em frente',
  'Evento da igreja',
  'Ação social',
  'Outro',
]

export default function CartaoVisitante() {
  const [nome, setNome] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [bairro, setBairro] = useState('')
  const [comoConheceu, setComoConheceu] = useState('')
  const [primeiraVez, setPrimeiraVez] = useState(true)
  const [desejaOracao, setDesejaOracao] = useState(false)
  const [desejaVisita, setDesejaVisita] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [consentimento, setConsentimento] = useState(false)
  const [armadilha, setArmadilha] = useState('') // campo invisível contra robôs
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (armadilha) {
      setEnviado(true)
      return
    }
    const digitos = whatsapp.replace(/\D/g, '')
    if (nome.trim().length < 2) return setErro('Digite seu nome.')
    if (digitos.length < 10 || digitos.length > 13) return setErro('Digite seu WhatsApp com DDD. Ex.: (31) 99999-9999')
    if (!consentimento) return setErro('Para enviarmos o cartão, marque a autorização no final.')

    setEnviando(true)
    const { error } = await supabase.from('visitantes').insert({
      nome: nome.trim(),
      whatsapp: digitos,
      bairro: bairro.trim() || null,
      como_conheceu: comoConheceu || null,
      primeira_vez: primeiraVez,
      deseja_oracao: desejaOracao,
      deseja_visita: desejaVisita,
      mensagem: mensagem.trim() || null,
      consentimento: true,
      consentimento_versao: CONSENTIMENTO_VERSAO,
    })
    setEnviando(false)
    if (error) return setErro(traduzErro(error.message))
    setEnviado(true)
  }

  if (enviado) {
    return (
      <main className="publico">
        <img src={logo} alt={IGREJA.nome} className="publico-logo" />
        <section className="cartao sucesso">
          <div className="sucesso-icone" aria-hidden>💚</div>
          <h1>Que alegria ter você aqui{nome ? `, ${primeiroNome(nome)}` : ''}!</h1>
          <p>
            Recebemos seu cartão. Em breve alguém da nossa equipe vai falar com você pelo WhatsApp.
          </p>
          <p className="suave">Você é muito bem-vindo(a) à nossa família.</p>
        </section>
      </main>
    )
  }

  return (
    <main className="publico">
      <img src={logo} alt={IGREJA.nome} className="publico-logo" />
      <section className="cartao">
        <h1>Seja bem-vindo(a)!</h1>
        <p className="suave">
          Ficamos felizes com sua visita. Deixe seu contato para conhecermos você melhor.
        </p>

        <form onSubmit={enviar} noValidate>
          <label>
            Seu nome *
            <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} required />
          </label>

          <label>
            WhatsApp com DDD *
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              inputMode="tel"
              autoComplete="tel"
              placeholder="(31) 99999-9999"
              maxLength={20}
              required
            />
          </label>

          <label>
            Bairro onde mora
            <input value={bairro} onChange={(e) => setBairro(e.target.value)} maxLength={80} />
          </label>

          <label>
            Como conheceu a igreja?
            <select value={comoConheceu} onChange={(e) => setComoConheceu(e.target.value)}>
              <option value="">Escolha uma opção</option>
              {COMO_CONHECEU.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="escolhas">
            <legend>Marque o que quiser</legend>
            <label className="check">
              <input type="checkbox" checked={primeiraVez} onChange={(e) => setPrimeiraVez(e.target.checked)} />
              É minha primeira vez aqui
            </label>
            <label className="check">
              <input type="checkbox" checked={desejaOracao} onChange={(e) => setDesejaOracao(e.target.checked)} />
              Gostaria de receber oração
            </label>
            <label className="check">
              <input type="checkbox" checked={desejaVisita} onChange={(e) => setDesejaVisita(e.target.checked)} />
              Gostaria de receber uma visita
            </label>
          </fieldset>

          <label>
            Quer deixar um recado ou pedido de oração?
            <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} rows={3} maxLength={500} />
          </label>

          <input
            className="armadilha"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            value={armadilha}
            onChange={(e) => setArmadilha(e.target.value)}
            name="site"
          />

          <label className="check consentimento">
            <input type="checkbox" checked={consentimento} onChange={(e) => setConsentimento(e.target.checked)} />
            <span>
              Autorizo a {IGREJA.nome} a guardar estes dados e a entrar em contato comigo pelo WhatsApp. Eles serão
              vistos apenas pela equipe pastoral e de acolhimento, não serão compartilhados e posso pedir a exclusão a
              qualquer momento.
            </span>
          </label>

          {erro && <p className="erro" role="alert">{erro}</p>}

          <button className="botao principal grande" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar meu cartão'}
          </button>
        </form>
      </section>
      <p className="rodape">{IGREJA.endereco}</p>
    </main>
  )
}
