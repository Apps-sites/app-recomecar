import { Inbox } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho } from '../components/equipe/ui'
import { useAuth } from '../lib/auth'
import { avisarPedidosMudaram } from '../lib/pedidos'
import { aguardaEquipe, NOMES_PAPEL, supabase, traduzErro, type Papel, type Perfil } from '../lib/supabase'

type PapelEquipe = 'servo' | 'membro' | 'acolhimento' | 'secretaria' | 'admin'
type Convite = { email: string; papel: PapelEquipe; criado_em: string }

const PAPEIS_EQUIPE: PapelEquipe[] = ['servo', 'membro', 'acolhimento', 'secretaria', 'admin']

const DESCRICAO: Record<PapelEquipe, string> = {
  servo: 'Área da equipe como servo: escalas, comunicados e os próprios ministérios.',
  membro: 'Vê só a área do membro: os próprios dados, a família e os ministérios. Se for líder de um ministério, vê também a equipe dele.',
  acolhimento: 'Área do membro + acompanha os visitantes.',
  secretaria: 'Área do membro + visitantes + cadastra pessoas, famílias e ministérios.',
  admin: 'Acesso total, inclusive autorizar contas.',
}

export default function Equipe() {
  const { perfil: eu } = useAuth()
  const [perfis, setPerfis] = useState<Perfil[]>([])
  const [convites, setConvites] = useState<Convite[]>([])
  const [email, setEmail] = useState('')
  const [papel, setPapel] = useState<PapelEquipe>('servo')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async () => {
    const [p, c] = await Promise.all([
      supabase.from('perfis').select('*').order('criado_em'),
      supabase.from('convites').select('*').order('criado_em'),
    ])
    setPerfis((p.data as Perfil[]) ?? [])
    setConvites((c.data as Convite[]) ?? [])
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function mudarPapel(p: Perfil, novo: Papel, mensagem?: string) {
    setErro('')
    setAviso('')
    if (p.id === eu?.id && novo !== 'admin') {
      const admins = perfis.filter((x) => x.papel === 'admin').length
      if (admins <= 1) return setErro('Você é o único administrador. Autorize outro administrador antes de mudar o seu acesso.')
      if (!confirm('Você vai tirar o seu próprio acesso de administrador. Continuar?')) return
    }
    const { error } = await supabase.from('perfis').update({ papel: novo }).eq('id', p.id)
    if (error) return setErro(traduzErro(error.message))
    if (mensagem) setAviso(mensagem)
    avisarPedidosMudaram()
    carregar()
  }

  async function convidar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setAviso('')
    const { error } = await supabase.from('convites').insert({ email: email.trim().toLowerCase(), papel })
    if (error) return setErro(traduzErro(error.message))
    setAviso(`Convite registrado. Quando ${email.trim()} criar a conta, já entra como ${NOMES_PAPEL[papel]}.`)
    setEmail('')
    carregar()
  }

  async function removerConvite(c: Convite) {
    await supabase.from('convites').delete().eq('email', c.email)
    carregar()
  }

  const pendentes = perfis.filter(aguardaEquipe)
  const ordemPapel: Record<string, number> = { admin: 0, secretaria: 1, acolhimento: 2, servo: 3, membro: 4 }
  const equipe = perfis
    .filter((p) => p.papel in ordemPapel)
    .sort((a, b) => ordemPapel[a.papel] - ordemPapel[b.papel] || (a.nome || '').localeCompare(b.nome || ''))
  const recusados = perfis.filter((p) => p.papel === 'recusado')

  return (
    <div className="eq-pagina tela">
      <Cabecalho
        titulo="Permissões"
        voltar="/equipe/admin"
        subtitulo="Quem pode entrar no app e o nível de cada pessoa. Ministérios e lideranças ficam em Servos e líderes."
      />
      {aviso && <p className="aviso bloco-aviso">{aviso}</p>}
      {erro && <p className="erro bloco-aviso">{erro}</p>}

      <Link to="/equipe/solicitacoes" className={pendentes.length ? 'eq-alerta' : 'eq-alerta calmo'}>
        <Inbox size={22} aria-hidden="true" />
        <span>
          <strong>{pendentes.length ? `${pendentes.length} ${pendentes.length > 1 ? 'pedidos' : 'pedido'} para a área da equipe` : 'Nenhum pedido para a área da equipe'}</strong>
          <small>Aprovar contas, escolher ministérios e líderes em Solicitações</small>
        </span>
      </Link>

      <section className="painel-bloco">
        <h2>Quem tem acesso</h2>
        <ul className="lista-equipe">
          {equipe.map((p) => (
            <li key={p.id}>
              <div>
                <strong>
                  {p.nome || 'Sem nome'}
                  {p.id === eu?.id && <span className="suave"> (você)</span>}
                </strong>
                <span className="suave">{p.email}</span>
              </div>
              <select value={p.papel} onChange={(e) => mudarPapel(p, e.target.value as Papel)}>
                {PAPEIS_EQUIPE.map((x) => (
                  <option key={x} value={x}>
                    {NOMES_PAPEL[x]}
                  </option>
                ))}
                <option value="recusado">Remover acesso</option>
              </select>
            </li>
          ))}
        </ul>
      </section>

      <section className="painel-bloco">
        <h2>Convidar alguém</h2>
        <p className="suave">Quem criar a conta com este e-mail já entra autorizado, sem precisar de aprovação.</p>
        <form onSubmit={convidar} className="form-convite">
          <input type="email" placeholder="email@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <select value={papel} onChange={(e) => setPapel(e.target.value as PapelEquipe)}>
            {PAPEIS_EQUIPE.map((x) => (
              <option key={x} value={x}>
                {NOMES_PAPEL[x]}
              </option>
            ))}
          </select>
          <button className="botao principal">Convidar</button>
        </form>
        <p className="suave pequeno">{DESCRICAO[papel]}</p>
        {convites.length > 0 && (
          <ul className="lista-equipe">
            {convites.map((c) => (
              <li key={c.email}>
                <div>
                  <strong>{c.email}</strong>
                  <span className="suave">{NOMES_PAPEL[c.papel]} · ainda não criou a conta</span>
                </div>
                <button className="link" onClick={() => removerConvite(c)}>
                  Cancelar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recusados.length > 0 && (
        <section className="painel-bloco">
          <h2>Sem acesso</h2>
          <ul className="lista-equipe">
            {recusados.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.nome || 'Sem nome'}</strong>
                  <span className="suave">{p.email}</span>
                </div>
                <button className="botao secundario" onClick={() => mudarPapel(p, 'membro')}>
                  Devolver acesso de membro
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
