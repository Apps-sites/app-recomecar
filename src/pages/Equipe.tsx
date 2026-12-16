import { Inbox, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho } from '../components/equipe/ui'
import { useAuth } from '../lib/auth'
import { avisarPedidosMudaram } from '../lib/pedidos'
import { aguardaEquipe, NOMES_PAPEL, supabase, traduzErro, type Papel, type Perfil } from '../lib/supabase'

type PapelEquipe = 'admin' | 'servo' | 'membro'
type Convite = { email: string; nome: string | null; papel: PapelEquipe; criado_em: string }

const PAPEIS_EQUIPE: PapelEquipe[] = ['admin', 'servo', 'membro']

export default function Equipe() {
  const { perfil: eu } = useAuth()
  const [perfis, setPerfis] = useState<Perfil[]>([])
  const [convites, setConvites] = useState<Convite[]>([])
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
    // Membro sai dos ministérios (membro não tem área da equipe)
    const { error } =
      novo === 'membro'
        ? await supabase.rpc('definir_acesso', { p_perfil: p.id, p_papel: 'membro', p_ministerios: [], p_lider_de: [] })
        : await supabase.from('perfis').update({ papel: novo }).eq('id', p.id)
    if (error) return setErro(traduzErro(error.message))
    if (mensagem) setAviso(mensagem)
    avisarPedidosMudaram()
    carregar()
  }

  async function removerConvite(c: Convite) {
    await supabase.from('convites').delete().eq('email', c.email)
    carregar()
  }

  const pendentes = perfis.filter(aguardaEquipe)
  const ordemPapel: Record<string, number> = { admin: 0, servo: 1, membro: 2 }
  const equipe = perfis
    .filter((p) => p.papel in ordemPapel)
    .sort((a, b) => ordemPapel[a.papel] - ordemPapel[b.papel] || (a.nome || '').localeCompare(b.nome || ''))
  const recusados = perfis.filter((p) => p.papel === 'recusado')

  return (
    <div className="eq-pagina tela">
      <Cabecalho
        titulo="Permissões"
        voltar="/equipe/admin"
        subtitulo="Quem pode entrar no app e o tipo de conta de cada pessoa. Ministérios e lideranças ficam em Servos e líderes."
      />
      <Link to="/equipe/contas/nova" className="eq-btn eq-btn-principal eq-btn-largo">
        <UserPlus size={20} aria-hidden="true" /> Criar conta
      </Link>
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

      {convites.length > 0 && (
        <section className="painel-bloco">
          <h2>Contas criadas que ainda não entraram</h2>
          <p className="suave">A pessoa entra com este e-mail pelo Google ou criando uma senha em "Criar conta" com o mesmo e-mail.</p>
          <ul className="lista-equipe">
            {convites.map((c) => (
              <li key={c.email}>
                <div>
                  <strong>{c.nome || c.email}</strong>
                  <span className="suave">
                    {c.nome ? `${c.email} · ` : ''}
                    {NOMES_PAPEL[c.papel]}
                  </span>
                </div>
                <button className="link" onClick={() => removerConvite(c)}>
                  Cancelar
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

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
