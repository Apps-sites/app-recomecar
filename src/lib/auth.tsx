import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase, type MembroMinisterio, type Perfil, type Pessoa } from './supabase'

type AuthState = {
  carregando: boolean
  sessao: Session | null
  perfil: Perfil | null
  /** Cadastro da pessoa ligado à conta (área do membro) */
  pessoa: Pessoa | null
  /** Ministérios em que a pessoa é líder */
  liderDe: string[]
  /** Ministérios em que a pessoa serve (inclui os que lidera) */
  servoDe: string[]
  recuperandoSenha: boolean
  recarregarPerfil: () => Promise<void>
  sair: () => Promise<void>
}

/** Foto escolhida no cadastro de servos, guardada até o primeiro acesso */
export const CHAVE_FOTO_PENDENTE = 'recomecar-foto-pendente:'

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true)
  const [sessao, setSessao] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [pessoa, setPessoa] = useState<Pessoa | null>(null)
  const [liderDe, setLiderDe] = useState<string[]>([])
  const [servoDe, setServoDe] = useState<string[]>([])
  const [recuperandoSenha, setRecuperandoSenha] = useState(false)

  const buscarPerfil = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setPerfil(null)
      setPessoa(null)
      setLiderDe([])
      setServoDe([])
      return
    }
    const { data } = await supabase.from('perfis').select('*').eq('id', userId).maybeSingle()
    let p = (data as Perfil | null) ?? null
    // Foto escolhida no cadastro de servos: enviada no primeiro acesso
    if (p && !p.foto && p.email) {
      const chave = CHAVE_FOTO_PENDENTE + p.email.toLowerCase()
      const foto = localStorage.getItem(chave)
      if (foto) {
        const r = await supabase.rpc('definir_minha_foto', { p_foto: foto })
        if (!r.error) {
          localStorage.removeItem(chave)
          p = { ...p, foto }
        }
      }
    }
    let cadastro: Pessoa | null = null
    let lider: string[] = []
    let serve: string[] = []
    if (p && ehAutorizado(p)) {
      const r = await supabase.rpc('meu_cadastro')
      cadastro = ((r.data as Pessoa[] | null) ?? [])[0] ?? null
      if (cadastro) {
        const m = await supabase.from('ministerio_membros').select('*').eq('pessoa_id', cadastro.id)
        const vinculos = (m.data as MembroMinisterio[] | null) ?? []
        lider = vinculos.filter((x) => x.lider).map((x) => x.ministerio_id)
        serve = vinculos.map((x) => x.ministerio_id)
      }
    }
    setPessoa(cadastro)
    setLiderDe(lider)
    setServoDe(serve)
    setPerfil(p)
  }, [])

  useEffect(() => {
    let ativo = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!ativo) return
      setSessao(data.session)
      await buscarPerfil(data.session?.user.id)
      if (ativo) setCarregando(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((evento, novaSessao) => {
      setSessao(novaSessao)
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoSenha(true)
      // Fora do callback para não travar o cliente do Supabase
      setTimeout(() => {
        buscarPerfil(novaSessao?.user.id)
      }, 0)
    })
    return () => {
      ativo = false
      sub.subscription.unsubscribe()
    }
  }, [buscarPerfil])

  const recarregarPerfil = useCallback(() => buscarPerfil(sessao?.user.id), [buscarPerfil, sessao])

  const sair = useCallback(async () => {
    await supabase.auth.signOut()
    setPerfil(null)
  }, [])

  return (
    <AuthContext.Provider value={{ carregando, sessao, perfil, pessoa, liderDe, servoDe, recuperandoSenha, recarregarPerfil, sair }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de AuthProvider')
  return ctx
}

export function ehAutorizado(perfil: Perfil | null): boolean {
  return !!perfil && ['admin', 'secretaria', 'acolhimento', 'servo', 'membro'].includes(perfil.papel)
}

/** Nível na área da equipe */
export type Nivel = 'admin' | 'lider' | 'servo'

export type Acessos = {
  /** Nível na área da equipe (null = sem acesso) */
  nivel: Nivel | null
  /** Vê e acompanha os visitantes */
  visitantes: boolean
  /** Administração: pessoas, famílias, ministérios, relatórios (pastor e secretaria) */
  secretaria: boolean
  /** Vê ministérios (os seus, ou todos na administração) */
  ministerios: boolean
  /** Organiza escalas e comunicados (administração ou líder) */
  gerir: boolean
  /** Aniversários da igreja (administração) ou da equipe (líder) */
  aniversarios: boolean
  /** Aprova contas, define permissões e vê o registro de alterações */
  admin: boolean
  /** Entra na área da equipe */
  equipe: boolean
}

export function calcularAcessos(perfil: Perfil | null, liderDe: string[]): Acessos {
  const papel = perfil?.papel
  const secretaria = papel === 'admin' || papel === 'secretaria'
  const visitantes = secretaria || papel === 'acolhimento'
  const lider = liderDe.length > 0
  const nivel: Nivel | null = secretaria ? 'admin' : lider ? 'lider' : papel === 'servo' || papel === 'acolhimento' ? 'servo' : null
  const equipe = nivel !== null
  return {
    nivel,
    visitantes,
    secretaria,
    ministerios: equipe,
    gerir: secretaria || lider,
    aniversarios: secretaria || lider,
    admin: papel === 'admin',
    equipe,
  }
}

export function useAcessos(): Acessos {
  const { perfil, liderDe } = useAuth()
  // Mesmo objeto enquanto nada muda: as telas usam isto como dependência de carregamento
  return useMemo(() => calcularAcessos(perfil, liderDe), [perfil, liderDe])
}
