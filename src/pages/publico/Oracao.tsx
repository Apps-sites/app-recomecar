// Pedidos de oração: mural da igreja, fazer pedido e (para o pastor) os pedidos sigilosos.
import { Check, EyeOff, HandHeart, Lock, PartyPopper, Send, Trash2, Undo2, Users } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Carregando } from '../../components/Blocos'
import { ehAutorizado, useAcessos, useAuth } from '../../lib/auth'
import { quando } from '../../lib/datas'
import { supabase } from '../../lib/supabase'
import { formatarTelefone, linkWhatsapp, mascaraTelefone, primeiroNome } from '../../lib/whatsapp'
import Publica from './Publica'

type Pedido = {
  id: string
  nome: string | null
  anonimo: boolean
  contato: string | null
  texto: string
  para: 'igreja' | 'pastor'
  respondido: boolean
  testemunho: string | null
  oculto: boolean
  criado_em: string
  meu: boolean
  orando: number
  eu_orei: boolean
}

type Aba = 'mural' | 'pedir' | 'pastor'

export default function Oracao() {
  const { sessao, perfil } = useAuth()
  const acessos = useAcessos()
  const membro = !!sessao && ehAutorizado(perfil)
  const [aba, setAba] = useState<Aba>(membro ? 'mural' : 'pedir')
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    if (!membro) return
    const { data, error } = await supabase.rpc('mural_oracao')
    if (error) setErro(error.message)
    else setPedidos((data as Pedido[]) ?? [])
  }, [membro])

  useEffect(() => {
    setAba(membro ? 'mural' : 'pedir')
    carregar()
  }, [membro, carregar])

  const mural = pedidos?.filter((p) => p.para === 'igreja') ?? []
  const doPastor = pedidos?.filter((p) => p.para === 'pastor') ?? []
  const meusSigilosos = acessos.admin ? [] : doPastor.filter((p) => p.meu)
  const abertosPastor = doPastor.filter((p) => !p.respondido).length

  return (
    <Publica titulo="Oração" subtitulo="“Orai uns pelos outros.” — Tiago 5:16" icone={<HandHeart size={30} strokeWidth={1.8} />}>
      {membro && (
        <div className="abas-publica" role="tablist">
          <button role="tab" aria-selected={aba === 'mural'} className={aba === 'mural' ? 'ativo' : ''} onClick={() => setAba('mural')}>
            <Users size={18} aria-hidden="true" /> Mural
          </button>
          <button role="tab" aria-selected={aba === 'pedir'} className={aba === 'pedir' ? 'ativo' : ''} onClick={() => setAba('pedir')}>
            <Send size={18} aria-hidden="true" /> {acessos.admin ? 'Pedir' : 'Pedir oração'}
          </button>
          {acessos.admin && (
            <button role="tab" aria-selected={aba === 'pastor'} className={aba === 'pastor' ? 'ativo' : ''} onClick={() => setAba('pastor')}>
              <Lock size={18} aria-hidden="true" /> Pastor
              {abertosPastor > 0 && <span className="abas-contador">{abertosPastor}</span>}
            </button>
          )}
        </div>
      )}

      {erro && <p className="erro">{erro}</p>}

      {aba === 'pedir' && (
        <FormPedido
          membro={membro}
          aoEnviar={(para) => {
            carregar()
            if (membro) setAba(para === 'igreja' ? 'mural' : acessos.admin ? 'pastor' : 'mural')
          }}
        />
      )}

      {!membro && (
        <section className="bloco-marca">
          <h2>Mural de oração da igreja</h2>
          <p>Os membros podem ver os pedidos da igreja e tocar em “Estou orando” para apoiar os irmãos.</p>
          <Link to="/entrar" className="botao claro grande">
            Entrar como membro
          </Link>
        </section>
      )}

      {membro && aba === 'mural' && (
        <>
          {!pedidos && <Carregando />}
          {pedidos && (
            <button className="botao principal grande botao-pedir" onClick={() => setAba('pedir')}>
              <HandHeart size={22} aria-hidden="true" /> Fazer um pedido de oração
            </button>
          )}
          {pedidos && mural.length === 0 && <p className="vazio">Nenhum pedido no mural ainda. Seja o primeiro a pedir oração.</p>}
          <ul className="lista-oracao">
            {mural.map((p) => (
              <CartaoPedido key={p.id} p={p} admin={acessos.admin} aoMudar={carregar} />
            ))}
          </ul>
          {meusSigilosos.length > 0 && (
            <>
              <h2 className="titulo-secao">
                <Lock size={18} aria-hidden="true" /> Meus pedidos só para o pastor
              </h2>
              <ul className="lista-oracao">
                {meusSigilosos.map((p) => (
                  <CartaoPedido key={p.id} p={p} admin={false} aoMudar={carregar} />
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {membro && aba === 'pastor' && acessos.admin && (
        <>
          <p className="suave">Pedidos sigilosos: só você vê. Os de quem não tem conta trazem o telefone para retorno.</p>
          {doPastor.length === 0 && <p className="vazio">Nenhum pedido para o pastor.</p>}
          <ul className="lista-oracao">
            {doPastor.map((p) => (
              <CartaoPedido key={p.id} p={p} admin aoMudar={carregar} />
            ))}
          </ul>
        </>
      )}
    </Publica>
  )
}

function FormPedido({ membro, aoEnviar }: { membro: boolean; aoEnviar: (para: 'igreja' | 'pastor') => void }) {
  const [texto, setTexto] = useState('')
  const [para, setPara] = useState<'igreja' | 'pastor'>(membro ? 'igreja' : 'pastor')
  const [anonimo, setAnonimo] = useState(false)
  const [nome, setNome] = useState('')
  const [contato, setContato] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    const { error } = await supabase.rpc('pedir_oracao', {
      p_texto: texto,
      p_para: membro ? para : 'pastor',
      p_anonimo: membro && para === 'igreja' && anonimo,
      p_nome: membro ? null : nome,
      p_contato: membro ? null : contato.replace(/\D/g, '') || null,
    })
    setEnviando(false)
    if (error) return setErro(error.message)
    setTexto('')
    setAnonimo(false)
    if (membro) aoEnviar(para)
    else setEnviado(true)
  }

  if (enviado)
    return (
      <section className="painel-bloco centro sucesso-oracao">
        <span className="sucesso-selo" aria-hidden="true">
          <HandHeart size={38} />
        </span>
        <h2>Pedido enviado{nome ? `, ${primeiroNome(nome)}` : ''}!</h2>
        <p>O pastor recebeu o seu pedido e vai orar por você. Deus está contigo! 💚</p>
        <button className="botao secundario grande" onClick={() => setEnviado(false)}>
          Fazer outro pedido
        </button>
        <Link to="/" className="botao principal grande">
          Voltar ao início
        </Link>
      </section>
    )

  return (
    <form className="painel-bloco form-oracao" onSubmit={enviar}>
      <h2>Pelo que você quer que a gente ore?</h2>
      {!membro && (
        <>
          <label>
            Seu nome *
            <input value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={80} autoComplete="name" />
          </label>
          <label>
            WhatsApp (se quiser que o pastor fale com você)
            <input value={contato} onChange={(e) => setContato(mascaraTelefone(e.target.value))} inputMode="tel" placeholder="(31) 99999-9999" />
          </label>
        </>
      )}
      <label>
        Seu pedido *
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={5} required minLength={3} maxLength={1000} placeholder="Escreva aqui o seu pedido de oração…" />
      </label>

      {membro ? (
        <fieldset className="escolha-oracao">
          <legend>Quem pode ver o pedido?</legend>
          <label className={para === 'igreja' ? 'opcao-oracao ativo' : 'opcao-oracao'}>
            <input type="radio" name="para" checked={para === 'igreja'} onChange={() => setPara('igreja')} />
            <Users size={24} aria-hidden="true" />
            <span>
              <strong>Toda a igreja</strong>
              <small>Aparece no mural para os irmãos orarem</small>
            </span>
          </label>
          <label className={para === 'pastor' ? 'opcao-oracao ativo' : 'opcao-oracao'}>
            <input type="radio" name="para" checked={para === 'pastor'} onChange={() => setPara('pastor')} />
            <Lock size={24} aria-hidden="true" />
            <span>
              <strong>Só o pastor</strong>
              <small>Sigiloso: ninguém mais vê</small>
            </span>
          </label>
          {para === 'igreja' && (
            <label className="check">
              <input type="checkbox" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} />
              <span>Não mostrar o meu nome no mural</span>
            </label>
          )}
        </fieldset>
      ) : (
        <p className="aviso-sigilo">
          <Lock size={18} aria-hidden="true" /> Seu pedido vai direto para o pastor, em sigilo.
        </p>
      )}

      {erro && <p className="erro">{erro}</p>}
      <button className="botao principal grande" disabled={enviando}>
        <Send size={20} aria-hidden="true" /> {enviando ? 'Enviando…' : 'Enviar pedido'}
      </button>
    </form>
  )
}

function CartaoPedido({ p, admin, aoMudar }: { p: Pedido; admin: boolean; aoMudar: () => void }) {
  const [orando, setOrando] = useState(p.orando)
  const [euOrei, setEuOrei] = useState(p.eu_orei)
  const [respondendo, setRespondendo] = useState(false)
  const [testemunho, setTestemunho] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const autor = p.nome ? p.nome : 'Pedido anônimo'

  useEffect(() => {
    setOrando(p.orando)
    setEuOrei(p.eu_orei)
  }, [p.orando, p.eu_orei])

  async function orar() {
    const antes = euOrei
    setEuOrei(!antes)
    setOrando((n) => n + (antes ? -1 : 1))
    const { error } = await supabase.rpc('orar_por', { p_pedido: p.id })
    if (error) {
      setEuOrei(antes)
      setOrando((n) => n + (antes ? 1 : -1))
    }
  }

  async function chamar(fn: string, args: Record<string, unknown>, confirmar?: string) {
    if (confirmar && !window.confirm(confirmar)) return
    setOcupado(true)
    const { error } = await supabase.rpc(fn, { p_pedido: p.id, ...args })
    setOcupado(false)
    if (error) window.alert(error.message)
    else {
      setRespondendo(false)
      aoMudar()
    }
  }

  const podeMarcar = p.meu || admin
  const classes = ['cartao-oracao', p.respondido && 'respondido', p.para === 'pastor' && 'sigiloso', p.oculto && 'oculto'].filter(Boolean).join(' ')

  return (
    <li className={classes}>
      <div className="oracao-cabeca">
        <span className="oracao-avatar" aria-hidden="true">
          {p.nome && !p.anonimo ? p.nome.trim()[0] : <HandHeart size={20} />}
        </span>
        <div>
          <strong>
            {autor}
            {p.anonimo && admin && p.nome && <small> (anônimo no mural)</small>}
          </strong>
          <small>
            {quando(p.criado_em)}
            {p.meu && ' · seu pedido'}
          </small>
        </div>
      </div>
      {p.respondido && (
        <span className="selo-respondido">
          <PartyPopper size={16} aria-hidden="true" /> Deus respondeu
        </span>
      )}

      <p className="oracao-texto">{p.texto}</p>

      {p.respondido && p.testemunho && (
        <blockquote className="oracao-testemunho">
          <strong>Testemunho:</strong> {p.testemunho}
        </blockquote>
      )}
      {p.oculto && <p className="oracao-nota">Escondido do mural pelo pastor.</p>}
      {admin && p.contato && (
        <a className="botao whatsapp" href={linkWhatsapp(p.contato, `Olá, ${primeiroNome(p.nome ?? '')}! Aqui é da Igreja Batista Recomeçar. Recebemos o seu pedido de oração.`)} target="_blank" rel="noreferrer">
          WhatsApp {formatarTelefone(p.contato)}
        </a>
      )}

      {respondendo && (
        <div className="oracao-responder">
          <label>
            Quer contar o que Deus fez? (opcional)
            <textarea value={testemunho} onChange={(e) => setTestemunho(e.target.value)} rows={3} maxLength={600} />
          </label>
          <div className="acoes">
            <button className="botao principal" disabled={ocupado} onClick={() => chamar('oracao_respondida', { p_respondido: true, p_testemunho: testemunho })}>
              <Check size={18} aria-hidden="true" /> Confirmar
            </button>
            <button className="botao secundario" onClick={() => setRespondendo(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="oracao-acoes">
        {p.para === 'igreja' && (
          <button className={euOrei ? 'botao-orar ativo' : 'botao-orar'} onClick={orar} aria-pressed={euOrei}>
            🙏 {euOrei ? 'Estou orando' : 'Vou orar'}
            {orando > 0 && <span className="orar-numero">{orando}</span>}
          </button>
        )}
        {podeMarcar && !p.respondido && !respondendo && (
          <button className="botao-mini" onClick={() => setRespondendo(true)}>
            <PartyPopper size={16} aria-hidden="true" /> Deus respondeu
          </button>
        )}
        {podeMarcar && p.respondido && (
          <button className="botao-mini" disabled={ocupado} onClick={() => chamar('oracao_respondida', { p_respondido: false })}>
            <Undo2 size={16} aria-hidden="true" /> Desfazer
          </button>
        )}
        {admin && p.para === 'igreja' && (
          <button className="botao-mini" disabled={ocupado} onClick={() => chamar('ocultar_pedido_oracao', { p_oculto: !p.oculto })}>
            <EyeOff size={16} aria-hidden="true" /> {p.oculto ? 'Mostrar' : 'Esconder'}
          </button>
        )}
        {podeMarcar && (
          <button className="botao-mini perigo" disabled={ocupado} onClick={() => chamar('apagar_pedido_oracao', {}, 'Apagar este pedido de oração?')}>
            <Trash2 size={16} aria-hidden="true" /> Apagar
          </button>
        )}
      </div>
    </li>
  )
}
