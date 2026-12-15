// Cadastro de servos: dados, foto opcional e ministérios (vários).
// O nível de acesso NÃO é escolhido aqui: a conta nasce "aguardando aprovação"
// e só o administrador aprova (regra garantida no banco).
import { Camera, Check, MailCheck, UserPlus } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Avatar, IconeMinisterio } from '../../components/equipe/ui'
import { CONSENTIMENTO_VERSAO } from '../../config'
import { CHAVE_FOTO_PENDENTE, useAuth } from '../../lib/auth'
import { carregarMinisterios, reduzirFoto } from '../../lib/equipe'
import { supabase, traduzErro, type Ministerio } from '../../lib/supabase'
import { MolduraEntrada } from './EntrarEquipe'

export function mascaraTelefone(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export default function CadastroServo() {
  const { sessao, carregando } = useAuth()
  const [ministerios, setMinisterios] = useState<Ministerio[] | null>(null)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [senha, setSenha] = useState('')
  const [senha2, setSenha2] = useState('')
  const [foto, setFoto] = useState<string | null>(null)
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [aceite, setAceite] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const arquivo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    carregarMinisterios().then(setMinisterios)
  }, [])

  if (!carregando && sessao && !enviado) return <Navigate to="/equipe" replace />

  function alternar(id: string) {
    setEscolhidos(escolhidos.includes(id) ? escolhidos.filter((x) => x !== id) : [...escolhidos, id])
  }

  async function escolherFoto(f: File | undefined) {
    if (!f) return
    try {
      setFoto(await reduzirFoto(f))
    } catch (e) {
      setErro((e as Error).message)
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (nome.trim().split(/\s+/).length < 2) return setErro('Digite o nome completo (nome e sobrenome).')
    if (telefone.replace(/\D/g, '').length < 10) return setErro('Digite o telefone com DDD.')
    if (senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    if (senha !== senha2) return setErro('As duas senhas não são iguais.')
    if (!escolhidos.length) return setErro('Escolha pelo menos um ministério em que você serve.')
    if (!aceite) return setErro('Para continuar, aceite o uso dos dados pela igreja.')
    setOcupado(true)
    const emailLimpo = email.trim().toLowerCase()
    const { data, error } = await supabase.auth.signUp({
      email: emailLimpo,
      password: senha,
      options: {
        // Somente dados pessoais: o banco cria a conta como membro e guarda o pedido para servir
        data: { nome: nome.trim(), telefone, ministerios: escolhidos, consentimento: CONSENTIMENTO_VERSAO },
        emailRedirectTo: window.location.origin + window.location.pathname,
      },
    })
    setOcupado(false)
    if (error) return setErro(traduzErro(error.message))
    // A foto vai para o banco no primeiro acesso (depois de confirmar o e-mail)
    if (foto) localStorage.setItem(CHAVE_FOTO_PENDENTE + emailLimpo, foto)
    setEnviado(true)
    if (data.session) window.location.hash = '#/equipe'
  }

  if (enviado)
    return (
      <MolduraEntrada>
        <section className="eq-cartao eq-form eq-entrada-cartao eq-centro">
          <span className="eq-icone-titulo grande" aria-hidden="true">
            <MailCheck size={30} />
          </span>
          <h2>Cadastro enviado!</h2>
          <ol className="eq-passos">
            <li className="feito">
              <Check size={16} aria-hidden="true" /> Cadastro feito
            </li>
            <li>Confirme o seu e-mail pelo link que enviamos para {email.trim()}</li>
            <li>Pronto: a área do membro já fica liberada</li>
            <li>O líder do ministério ou o administrador aprova o seu acesso à área da equipe</li>
          </ol>
          <p className="eq-suave">Depois da aprovação, entre com seu e-mail e senha para ver suas escalas e comunicados.</p>
          <Link to="/equipe/entrar" className="eq-btn eq-btn-principal eq-btn-largo">
            Ir para a entrada
          </Link>
        </section>
      </MolduraEntrada>
    )

  return (
    <MolduraEntrada>
      <form className="eq-cartao eq-form eq-entrada-cartao eq-cadastro" onSubmit={enviar} noValidate>
        <span className="eq-icone-titulo" aria-hidden="true">
          <UserPlus size={22} />
        </span>
        <h2>Cadastro de servo</h2>
        <p className="eq-suave">Preencha seus dados. A área do membro libera na hora; a área da equipe, depois da aprovação do líder ou do administrador.</p>

        <div className="eq-foto-cadastro">
          <Avatar nome={nome || '?'} foto={foto} tamanho="g" />
          <div>
            <button type="button" className="eq-btn eq-btn-suave" onClick={() => arquivo.current?.click()}>
              <Camera size={16} aria-hidden="true" /> {foto ? 'Trocar foto' : 'Adicionar foto'}
            </button>
            <small className="eq-suave">Opcional</small>
          </div>
          <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => escolherFoto(e.target.files?.[0])} />
        </div>

        <label className="eq-campo">
          <span>Nome completo</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} required />
        </label>
        <label className="eq-campo">
          <span>E-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="eq-campo">
          <span>Telefone (WhatsApp)</span>
          <input type="tel" inputMode="tel" value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} placeholder="(31) 90000-0000" autoComplete="tel" required />
        </label>
        <div className="eq-campos-lado">
          <label className="eq-campo">
            <span>Senha</span>
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" minLength={6} required />
          </label>
          <label className="eq-campo">
            <span>Confirmar senha</span>
            <input type="password" value={senha2} onChange={(e) => setSenha2(e.target.value)} autoComplete="new-password" minLength={6} required />
          </label>
        </div>

        <fieldset className="eq-campo">
          <legend>
            Em quais ministérios você serve? {escolhidos.length > 0 && <small>· {escolhidos.length} escolhido(s)</small>}
          </legend>
          <p className="eq-suave">Pode marcar mais de um.</p>
          {!ministerios ? (
            <p className="eq-suave">Carregando ministérios…</p>
          ) : (
            <div className="eq-grade-escolha">
              {ministerios.map((m) => {
                const marcado = escolhidos.includes(m.id)
                return (
                  <button type="button" key={m.id} className={marcado ? 'eq-opcao marcado' : 'eq-opcao'} onClick={() => alternar(m.id)} aria-pressed={marcado}>
                    <IconeMinisterio ministerio={m} tamanho="p" />
                    <span>{m.nome}</span>
                    <span className="eq-check" aria-hidden="true">
                      {marcado && <Check size={14} />}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </fieldset>

        <label className="eq-aceite">
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
          <span>Autorizo a Igreja Batista Recomeçar a usar estes dados para organizar os ministérios e as escalas (LGPD).</span>
        </label>

        {erro && (
          <p className="eq-erro" role="alert">
            {erro}
          </p>
        )}
        <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={ocupado}>
          {ocupado ? 'Enviando…' : 'Enviar cadastro'}
        </button>
        <Link to="/equipe/entrar" className="eq-link eq-centro">
          Já tenho acesso: entrar
        </Link>
      </form>
    </MolduraEntrada>
  )
}
