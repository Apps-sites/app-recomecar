// Aprovar conta / ajustar acesso: nível, ministérios (vários) e lideranças.
// Tudo é gravado de uma vez pela função definir_acesso, que só o administrador executa.
import { Check, Star } from 'lucide-react'
import { useState } from 'react'
import { avisarNotificacoesMudaram } from '../../lib/equipe'
import { supabase, traduzErro, type Ministerio, type Papel } from '../../lib/supabase'
import { avisarPedidosMudaram } from '../../lib/pedidos'
import { IconeMinisterio } from './ui'

export type TipoConta = 'admin' | 'lider' | 'servo' | 'membro'

export const TIPOS_CONTA: { tipo: TipoConta; nome: string; texto: string }[] = [
  { tipo: 'admin', nome: 'Administrador', texto: 'Faz tudo: cria contas, painel, pessoas, ministérios e visitantes.' },
  { tipo: 'lider', nome: 'Líder de ministério', texto: 'Cuida do próprio ministério: escalas, avisos e contas de servos e membros.' },
  { tipo: 'servo', nome: 'Servo', texto: 'Acompanha as escalas e os avisos do ministério.' },
  { tipo: 'membro', nome: 'Membro', texto: 'Só a área do membro, sem a área da equipe.' },
]

/** O tipo de conta atual de alguém: o líder é um servo com estrela num ministério */
export function tipoDaConta(papel: Papel | undefined, lideraAlgum: boolean): TipoConta | null {
  if (papel === 'admin') return 'admin'
  if (papel === 'servo') return lideraAlgum ? 'lider' : 'servo'
  if (papel === 'membro') return 'membro'
  return null
}

export const NOME_TIPO: Record<TipoConta, string> = { admin: 'Administrador', lider: 'Líder de ministério', servo: 'Servo', membro: 'Membro' }

const PAPEL_DO_TIPO: Record<TipoConta, Papel> = { admin: 'admin', lider: 'servo', servo: 'servo', membro: 'membro' }

export default function EditorAcesso(props: {
  perfilId: string
  papelAtual: Papel
  ministerios: Ministerio[]
  marcados: string[]
  lideres: string[]
  aprovar?: boolean
  /** Ministérios pedidos (Recusar apaga só o pedido; a pessoa continua membro) */
  solicitados?: string[]
  onSalvo: (msg: string) => void
  onCancelar?: () => void
}) {
  const [tipo, setTipo] = useState<TipoConta>(
    props.papelAtual === 'admin' ? 'admin' : props.lideres.length ? 'lider' : props.papelAtual === 'membro' && !props.aprovar ? 'membro' : 'servo',
  )
  const [marcados, setMarcados] = useState<string[]>(props.marcados)
  const [lideres, setLideres] = useState<string[]>(props.lideres)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  function alternar(id: string) {
    if (marcados.includes(id)) {
      setMarcados(marcados.filter((m) => m !== id))
      setLideres(lideres.filter((m) => m !== id))
    } else setMarcados([...marcados, id])
  }

  function alternarLider(id: string) {
    if (lideres.includes(id)) setLideres(lideres.filter((m) => m !== id))
    else {
      setLideres([...lideres, id])
      if (!marcados.includes(id)) setMarcados([...marcados, id])
    }
  }

  async function salvar(novoTipo: TipoConta) {
    setErro('')
    const novoPapel = PAPEL_DO_TIPO[novoTipo]
    if (novoTipo === 'lider' && !lideres.length) return setErro('Toque na estrela do ministério que a pessoa vai liderar.')
    if (novoTipo === 'servo' && !marcados.length) return setErro('Escolha pelo menos um ministério.')
    setSalvando(true)
    const { error } = await supabase.rpc('definir_acesso', {
      p_perfil: props.perfilId,
      p_papel: novoPapel,
      p_ministerios: novoTipo === 'membro' ? [] : marcados,
      p_lider_de: novoTipo === 'lider' || novoTipo === 'admin' ? lideres : [],
    })
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    avisarPedidosMudaram()
    avisarNotificacoesMudaram()
    props.onSalvo(props.aprovar ? 'Acesso aprovado.' : `Agora a conta é: ${NOME_TIPO[novoTipo]}.`)
  }

  async function recusar() {
    setErro('')
    if (!confirm('Recusar o pedido para a área da equipe? A pessoa continua com acesso à área do membro.')) return
    setSalvando(true)
    for (const m of props.solicitados ?? []) {
      const { error } = await supabase.rpc('dispensar_solicitacao', { p_perfil: props.perfilId, p_ministerio: m })
      if (error) {
        setSalvando(false)
        return setErro(traduzErro(error.message))
      }
    }
    setSalvando(false)
    avisarPedidosMudaram()
    avisarNotificacoesMudaram()
    props.onSalvo('Pedido recusado. A pessoa continua com acesso à área do membro.')
  }

  return (
    <div className="eq-editor-acesso eq-aparecer">
      {erro && <p className="eq-erro">{erro}</p>}
      <fieldset className="eq-campo">
        <legend>Tipo de conta</legend>
        <div className="eq-opcoes-nivel">
          {TIPOS_CONTA.map((n) => (
            <label key={n.tipo} className={tipo === n.tipo ? 'ativo' : ''}>
              <input type="radio" name={`nivel-${props.perfilId}`} checked={tipo === n.tipo} onChange={() => setTipo(n.tipo)} />
              <span>
                <strong>{n.nome}</strong>
                <small>{n.texto}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {tipo !== 'membro' && (
      <fieldset className="eq-campo">
        <legend>Ministérios {marcados.length > 0 && <small>· {marcados.length} escolhido(s)</small>}</legend>
        <p className="eq-suave">{tipo === 'servo' ? 'Toque para incluir.' : 'Toque para incluir. A estrela define quem lidera.'}</p>
        <ul className="eq-escolher-ministerios">
          {props.ministerios.map((m) => {
            const marcado = marcados.includes(m.id)
            const lider = lideres.includes(m.id)
            return (
              <li key={m.id} className={marcado ? 'marcado' : ''}>
                <button type="button" className="eq-escolher" onClick={() => alternar(m.id)} aria-pressed={marcado}>
                  <span className="eq-check" aria-hidden="true">
                    {marcado && <Check size={16} />}
                  </span>
                  <IconeMinisterio ministerio={m} tamanho="p" />
                  <span>{m.nome}</span>
                </button>
                {tipo !== 'servo' && (
                <button
                  type="button"
                  className={lider ? 'eq-estrela ativo' : 'eq-estrela'}
                  onClick={() => alternarLider(m.id)}
                  aria-pressed={lider}
                  aria-label={`Líder de ${m.nome}`}
                  title="Líder deste ministério"
                >
                  <Star size={18} fill={lider ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
                )}
              </li>
            )
          })}
        </ul>
      </fieldset>
      )}
      <div className="eq-acoes-rapidas">
        <button className="eq-btn eq-btn-principal" onClick={() => salvar(tipo)} disabled={salvando}>
          <Check size={18} aria-hidden="true" /> {props.aprovar ? 'Aprovar' : 'Salvar tipo de conta'}
        </button>
        {props.aprovar && (
          <button className="eq-btn eq-btn-perigo" onClick={recusar} disabled={salvando}>
            Recusar pedido
          </button>
        )}
        {props.onCancelar && (
          <button className="eq-btn eq-btn-suave" onClick={props.onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </div>
  )
}
