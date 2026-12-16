// Criar conta: o administrador cria qualquer tipo; o líder cria servos
// (nos ministérios que lidera); o Acolhimento (líder e servos) cria membros.
// A pessoa depois entra com o e-mail cadastrado.
import { Check, UserPlus } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Cabecalho, IconeMinisterio } from '../../components/equipe/ui'
import { TIPOS_CONTA, type TipoConta } from '../../components/equipe/EditorAcesso'
import { useAcessos, useAuth } from '../../lib/auth'
import { avisarNotificacoesMudaram, carregarMinisterios, primeiroNome } from '../../lib/equipe'
import { supabase, traduzErro, type Ministerio } from '../../lib/supabase'
import { mascaraTelefone } from '../../lib/whatsapp'

export default function CriarConta() {
  const acessos = useAcessos()
  const { liderDe } = useAuth()
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const souLider = liderDe.length > 0
  const tipos = TIPOS_CONTA.filter((t) => acessos.admin || (t.tipo === 'servo' && souLider) || (t.tipo === 'membro' && acessos.visitantes))
  const [tipo, setTipo] = useState<TipoConta>(acessos.admin || !souLider ? 'membro' : 'servo')
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [erro, setErro] = useState('')
  const [pronto, setPronto] = useState('')
  const [salvando, setSalvando] = useState(false)

  const opcoes = acessos.admin ? ministerios : ministerios.filter((m) => liderDe.includes(m.id))
  const comMinisterio = tipo === 'servo' || tipo === 'lider'

  useEffect(() => {
    carregarMinisterios().then((m) => setMinisterios(m))
  }, [])

  // Líder de um ministério só: já vem marcado
  useEffect(() => {
    if (!acessos.admin && opcoes.length === 1 && !escolhidos.length) setEscolhidos([opcoes[0].id])
  }, [acessos.admin, opcoes, escolhidos.length])

  function alternar(id: string) {
    setEscolhidos(escolhidos.includes(id) ? escolhidos.filter((x) => x !== id) : [...escolhidos, id])
  }

  async function criar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (nome.trim().length < 2) return setErro('Digite o nome da pessoa.')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro('Digite o e-mail que a pessoa vai usar para entrar no app.')
    const digitos = whatsapp.replace(/\D/g, '')
    if (digitos && digitos.length < 10) return setErro('Confira o WhatsApp com DDD.')
    if (comMinisterio && !escolhidos.length) return setErro(tipo === 'lider' ? 'Escolha o ministério que a pessoa vai liderar.' : 'Escolha o ministério.')
    setSalvando(true)
    const { data, error } = await supabase.rpc('criar_conta', {
      p_nome: nome.trim(),
      p_email: email.trim(),
      p_whatsapp: digitos,
      p_tipo: tipo,
      p_ministerios: comMinisterio ? escolhidos : [],
    })
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    avisarNotificacoesMudaram()
    const quem = primeiroNome(nome.trim())
    const tipoNome = TIPOS_CONTA.find((t) => t.tipo === tipo)?.nome ?? ''
    setPronto(
      data === 'atualizada'
        ? `${quem} já tinha conta no app. A conta agora é de ${tipoNome}.`
        : `Conta de ${tipoNome} criada! Avise ${quem}: é só entrar no app com o e-mail ${email.trim().toLowerCase()}, pelo Google ou criando uma senha em "Criar conta" com esse mesmo e-mail.`,
    )
    setNome('')
    setEmail('')
    setWhatsapp('')
    if (acessos.admin || opcoes.length !== 1) setEscolhidos([])
  }

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo="Criar conta"
        voltar={acessos.admin ? '/equipe/acessos' : '/equipe'}
        subtitulo={
          acessos.admin
            ? 'Administradores, líderes, servos e membros.'
            : tipos.length > 1
              ? 'Servos do seu ministério e membros da igreja.'
              : tipos[0]?.tipo === 'servo'
                ? 'Servos do seu ministério.'
                : 'Membros da igreja.'
        }
      />

      {pronto && (
        <p className="aviso bloco-aviso" role="status">
          ✅ {pronto}
        </p>
      )}

      <form onSubmit={criar} className="eq-cartao eq-form">
        <label className="eq-campo">
          <span>Nome completo</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="off" maxLength={120} required />
        </label>
        <label className="eq-campo">
          <span>E-mail (para entrar no app)</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" required />
        </label>
        <label className="eq-campo">
          <span>WhatsApp (opcional)</span>
          <input inputMode="tel" placeholder="(31) 90000-0000" value={whatsapp} onChange={(e) => setWhatsapp(mascaraTelefone(e.target.value))} />
        </label>

        <fieldset className="eq-campo">
          <legend>Tipo de conta</legend>
          <div className="eq-opcoes-nivel">
            {tipos.map((t) => (
              <label key={t.tipo} className={tipo === t.tipo ? 'ativo' : ''}>
                <input type="radio" name="tipo-conta" checked={tipo === t.tipo} onChange={() => setTipo(t.tipo)} />
                <span>
                  <strong>{t.nome}</strong>
                  <small>{t.texto}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {comMinisterio && (
          <fieldset className="eq-campo">
            <legend>{tipo === 'lider' ? 'Ministério que vai liderar' : 'Ministério'}</legend>
            <div className="eq-chips">
              {opcoes.map((m) => {
                const marcado = escolhidos.includes(m.id)
                return (
                  <button key={m.id} type="button" className={`eq-chip${marcado ? ' ativo' : ''}`} aria-pressed={marcado} onClick={() => alternar(m.id)}>
                    <IconeMinisterio ministerio={m} tamanho="p" /> {m.nome}
                    {marcado && <Check size={14} aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}

        {erro && (
          <p className="eq-erro" role="alert">
            {erro}
          </p>
        )}
        <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={salvando}>
          <UserPlus size={18} aria-hidden="true" /> {salvando ? 'Criando…' : 'Criar conta'}
        </button>
      </form>
    </div>
  )
}
