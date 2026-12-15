// Telas de espera da área da equipe: conta aguardando aprovação, recusada ou sem acesso
import { Camera, Check, Clock, HandHeart, House, LogOut, RefreshCw, Send, ShieldX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, IconeMinisterio } from '../../components/equipe/ui'
import { useAuth } from '../../lib/auth'
import { carregarMinisterios, primeiroNome, reduzirFoto } from '../../lib/equipe'
import { supabase, traduzErro, type Ministerio } from '../../lib/supabase'
import { MolduraEntrada } from './EntrarEquipe'

export function AguardandoEquipe() {
  const { perfil, sair, recarregarPerfil } = useAuth()
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [verificando, setVerificando] = useState(false)
  const [erro, setErro] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    carregarMinisterios().then(setMinisterios)
  }, [])

  async function verificar() {
    setVerificando(true)
    await recarregarPerfil()
    setVerificando(false)
  }

  async function trocarFoto(f: File | undefined) {
    if (!f) return
    try {
      const { error } = await supabase.rpc('definir_minha_foto', { p_foto: await reduzirFoto(f) })
      if (error) return setErro(traduzErro(error.message))
      recarregarPerfil()
    } catch (e) {
      setErro((e as Error).message)
    }
  }

  if (perfil?.papel === 'recusado')
    return (
      <MolduraEntrada>
        <section className="eq-cartao eq-form eq-entrada-cartao eq-centro">
          <span className="eq-icone-titulo grande perigo" aria-hidden="true">
            <ShieldX size={30} />
          </span>
          <h2>Acesso não aprovado</h2>
          <p>O administrador não aprovou o acesso desta conta à área da equipe.</p>
          <p className="eq-suave">Se achar que foi um engano, fale com o pastor ou com a secretaria.</p>
          <Link to="/" className="eq-btn eq-btn-suave eq-btn-largo">
            Página inicial
          </Link>
          <button className="eq-btn eq-btn-perigo eq-btn-largo" onClick={sair}>
            <LogOut size={18} aria-hidden="true" /> Sair
          </button>
        </section>
      </MolduraEntrada>
    )

  const pedidos = ministerios.filter((m) => perfil?.ministerios_solicitados?.includes(m.id))
  return (
    <MolduraEntrada>
      <section className="eq-cartao eq-form eq-entrada-cartao eq-centro">
        <div className="eq-perfil-foto">
          <Avatar nome={perfil?.nome || perfil?.email || '?'} foto={perfil?.foto} tamanho="gg" />
          <button className="eq-foto-botao" onClick={() => arquivo.current?.click()} aria-label="Adicionar foto">
            <Camera size={18} aria-hidden="true" />
          </button>
          <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => trocarFoto(e.target.files?.[0])} />
        </div>
        <h2>Quase lá{perfil?.nome ? `, ${primeiroNome(perfil.nome)}` : ''}!</h2>
        <p>Seu pedido para servir foi enviado ao líder do ministério e ao administrador.</p>
        <ol className="eq-passos">
          <li className="feito">
            <Check size={16} aria-hidden="true" /> Conta criada
          </li>
          <li className="feito">
            <Check size={16} aria-hidden="true" /> Área do membro liberada
          </li>
          <li className="atual">
            <Clock size={16} aria-hidden="true" /> Aprovação para a área da equipe
          </li>
        </ol>
        {pedidos.length > 0 && (
          <div className="eq-solicitacao-mins">
            <small>Ministérios informados:</small>
            <div className="eq-chips">
              {pedidos.map((m) => (
                <span key={m.id} className="eq-chip">
                  <IconeMinisterio ministerio={m} tamanho="p" /> {m.nome}
                </span>
              ))}
            </div>
          </div>
        )}
        {erro && <p className="eq-erro">{erro}</p>}
        <button className="eq-btn eq-btn-principal eq-btn-largo" onClick={verificar} disabled={verificando}>
          <RefreshCw size={18} aria-hidden="true" /> {verificando ? 'Verificando…' : 'Verificar de novo'}
        </button>
        {perfil?.papel === 'membro' && (
          <Link to="/" className="eq-btn eq-btn-suave eq-btn-largo">
            <House size={18} aria-hidden="true" /> Enquanto isso, ir para a área do membro
          </Link>
        )}
        <button className="eq-link" onClick={sair}>
          Sair
        </button>
      </section>
    </MolduraEntrada>
  )
}

/** Conta de membro, sem nível na área da equipe: pode pedir para servir */
export function SemAcessoEquipe() {
  const { perfil, sair, recarregarPerfil } = useAuth()
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [pedir, setPedir] = useState(false)
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const podePedir = ['membro', 'servo', 'acolhimento'].includes(perfil?.papel ?? '')

  useEffect(() => {
    carregarMinisterios().then(setMinisterios)
  }, [])

  async function enviar() {
    if (!escolhidos.length) return setErro('Escolha pelo menos um ministério.')
    setErro('')
    setEnviando(true)
    const { error } = await supabase.rpc('pedir_para_servir', { p_ministerios: escolhidos })
    setEnviando(false)
    if (error) return setErro(traduzErro(error.message))
    await recarregarPerfil()
  }

  return (
    <MolduraEntrada>
      <section className="eq-cartao eq-form eq-entrada-cartao eq-centro">
        <span className="eq-icone-titulo grande" aria-hidden="true">
          <ShieldX size={30} />
        </span>
        <h2>Área restrita à equipe</h2>
        <p>
          {perfil?.nome ? `${primeiroNome(perfil.nome)}, sua` : 'Sua'} conta tem acesso à área do membro, mas ainda não à área da equipe.
        </p>
        {podePedir && !pedir && (
          <>
            <p className="eq-suave">Se você serve (ou quer servir) em algum ministério, peça o acesso aqui. O líder do ministério ou o administrador aprova.</p>
            <button className="eq-btn eq-btn-principal eq-btn-largo" onClick={() => setPedir(true)}>
              <HandHeart size={18} aria-hidden="true" /> Quero servir em um ministério
            </button>
          </>
        )}
        {pedir && (
          <div className="eq-pedir-servir">
            <p className="eq-suave">Toque nos ministérios em que você serve ou quer servir:</p>
            <div className="eq-chips">
              {ministerios.map((m) => {
                const marcado = escolhidos.includes(m.id)
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`eq-chip${marcado ? ' ativo' : ''}`}
                    aria-pressed={marcado}
                    onClick={() => setEscolhidos(marcado ? escolhidos.filter((x) => x !== m.id) : [...escolhidos, m.id])}
                  >
                    <IconeMinisterio ministerio={m} tamanho="p" /> {m.nome}
                    {marcado && <Check size={14} aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
            {erro && <p className="eq-erro">{erro}</p>}
            <button className="eq-btn eq-btn-principal eq-btn-largo" onClick={enviar} disabled={enviando}>
              <Send size={18} aria-hidden="true" /> {enviando ? 'Enviando…' : 'Enviar pedido'}
            </button>
          </div>
        )}
        <Link to="/" className={`eq-btn ${podePedir ? 'eq-btn-suave' : 'eq-btn-principal'} eq-btn-largo`}>
          Ir para a área do membro
        </Link>
        <button className="eq-link" onClick={sair}>
          Sair
        </button>
      </section>
    </MolduraEntrada>
  )
}
