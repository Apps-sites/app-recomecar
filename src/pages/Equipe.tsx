import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { NOMES_PAPEL, supabase, traduzErro, type Papel, type Perfil } from '../lib/supabase'

type Convite = { email: string; papel: Exclude<Papel, 'pendente'>; criado_em: string }

const PAPEIS: Papel[] = ['admin', 'secretaria', 'acolhimento', 'pendente']

export default function Equipe() {
  const { perfil: eu } = useAuth()
  const [perfis, setPerfis] = useState<Perfil[]>([])
  const [convites, setConvites] = useState<Convite[]>([])
  const [email, setEmail] = useState('')
  const [papel, setPapel] = useState<Convite['papel']>('acolhimento')
  const [erro, setErro] = useState('')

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

  async function mudarPapel(p: Perfil, novo: Papel) {
    setErro('')
    if (p.id === eu?.id && novo !== 'admin' && !confirm('Você vai tirar o seu próprio acesso de administrador. Continuar?'))
      return
    const { error } = await supabase.from('perfis').update({ papel: novo }).eq('id', p.id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  async function convidar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const { error } = await supabase.from('convites').insert({ email: email.trim().toLowerCase(), papel })
    if (error) return setErro(traduzErro(error.message))
    setEmail('')
    carregar()
  }

  async function removerConvite(c: Convite) {
    await supabase.from('convites').delete().eq('email', c.email)
    carregar()
  }

  const pendentes = perfis.filter((p) => p.papel === 'pendente')

  return (
    <div>
      {pendentes.length > 0 && (
        <section className="painel-bloco destaque">
          <h2>Aguardando liberação ({pendentes.length})</h2>
          <ul className="lista-equipe">
            {pendentes.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.nome || 'Sem nome'}</strong>
                  <span className="suave">{p.email}</span>
                </div>
                <div className="acoes">
                  <button className="botao principal" onClick={() => mudarPapel(p, 'acolhimento')}>
                    Liberar acolhimento
                  </button>
                  <button className="botao secundario" onClick={() => mudarPapel(p, 'secretaria')}>
                    Secretaria
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="painel-bloco">
        <h2>Equipe</h2>
        <ul className="lista-equipe">
          {perfis
            .filter((p) => p.papel !== 'pendente')
            .map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.nome || 'Sem nome'}</strong>
                  <span className="suave">{p.email}</span>
                </div>
                <select value={p.papel} onChange={(e) => mudarPapel(p, e.target.value as Papel)}>
                  {PAPEIS.map((x) => (
                    <option key={x} value={x}>
                      {x === 'pendente' ? 'Sem acesso' : NOMES_PAPEL[x]}
                    </option>
                  ))}
                </select>
              </li>
            ))}
        </ul>
      </section>

      <section className="painel-bloco">
        <h2>Convidar alguém</h2>
        <p className="suave">
          Quem criar a conta com este e-mail já entra com o acesso escolhido, sem precisar de liberação.
        </p>
        <form onSubmit={convidar} className="form-convite">
          <input type="email" placeholder="email@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <select value={papel} onChange={(e) => setPapel(e.target.value as Convite['papel'])}>
            <option value="acolhimento">{NOMES_PAPEL.acolhimento}</option>
            <option value="secretaria">{NOMES_PAPEL.secretaria}</option>
            <option value="admin">{NOMES_PAPEL.admin}</option>
          </select>
          <button className="botao principal">Convidar</button>
        </form>
        {erro && <p className="erro">{erro}</p>}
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
    </div>
  )
}
