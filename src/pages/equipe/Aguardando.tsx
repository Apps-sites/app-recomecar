// Telas de espera da área da equipe: conta aguardando aprovação, recusada ou sem acesso
import { Camera, Check, Clock, LogOut, RefreshCw, ShieldX } from 'lucide-react'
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
        <p>Sua solicitação foi enviada ao administrador.</p>
        <ol className="eq-passos">
          <li className="feito">
            <Check size={16} aria-hidden="true" /> Cadastro feito
          </li>
          <li className="atual">
            <Clock size={16} aria-hidden="true" /> Aprovação do administrador
          </li>
          <li>Acesso à área da equipe</li>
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
        <button className="eq-link" onClick={sair}>
          Sair
        </button>
      </section>
    </MolduraEntrada>
  )
}

/** Conta autorizada (membro), mas sem nível na área da equipe */
export function SemAcessoEquipe() {
  const { perfil, sair } = useAuth()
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
        <p className="eq-suave">Se você serve em algum ministério, peça ao pastor ou à secretaria para liberar o seu acesso como servo.</p>
        <Link to="/" className="eq-btn eq-btn-principal eq-btn-largo">
          Ir para a área do membro
        </Link>
        <button className="eq-link" onClick={sair}>
          Sair
        </button>
      </section>
    </MolduraEntrada>
  )
}
