import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase, type MembroMinisterio, type Perfil, type Pessoa } from './supabase'

type AuthState = {
  carregando: boolean
  sessao: Session | null
  perfil: Perfil | null
  /** Cadastro da pessoa ligado à conta (área do membro) */
  pessoa: Pessoa | null
  /** Ministérios em que a pessoa é líder */
  liderDe: string[]
  recuperandoSenha: boolean
  recarregarPerfil: () => Promise<void>
  sair: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true)
  const [sessao, setSessao] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [pessoa, setPessoa] = useState<Pessoa | null>(null)
  const [liderDe, setLiderDe] = useState<string[]>([])
  const [recuperandoSenha, setRecuperandoSenha] = useState(false)

  const buscarPerfil = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setPerfil(null)
      setPessoa(null)
      setLiderDe([])
      return
    }
    const { data } = await supabase.from('perfis').select('*').eq('id', userId).maybeSingle()
    const p = (data as Perfil | null) ?? null
    let cadastro: Pessoa | null = null
    let lider: string[] = []
    if (p && ehAutorizado(p)) {
      const r = await supabase.rpc('meu_cadastro')
      cadastro = ((r.data as Pessoa[] | null) ?? [])[0] ?? null
      if (cadastro) {
        const m = await supabase.from('ministerio_membros').select('*').eq('pessoa_id', cadastro.id)
        lider = ((m.data as MembroMinisterio[] | null) ?? []).filter((x) => x.lider).map((x) => x.ministerio_id)
      }
    }
    setPessoa(cadastro)
    setLiderDe(lider)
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
    <AuthContext.Provider value={{ carregando, sessao, perfil, pessoa, liderDe, recuperandoSenha, recarregarPerfil, sair }}>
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
  return !!perfil && ['admin', 'secretaria', 'acolhimento', 'membro'].includes(perfil.papel)
}

export type Acessos = {
  /** Vê e acompanha os visitantes (Etapa 1) */
  visitantes: boolean
  /** Cadastra pessoas, famílias e organiza os ministérios */
  secretaria: boolean
  /** Vê a equipe de pelo menos um ministério */
  ministerios: boolean
  /** Autoriza contas */
  admin: boolean
  /** Tem alguma coisa na área da equipe */
  equipe: boolean
}

export function calcularAcessos(perfil: Perfil | null, liderDe: string[]): Acessos {
  const papel = perfil?.papel
  const secretaria = papel === 'admin' || papel === 'secretaria'
  const visitantes = secretaria || papel === 'acolhimento'
  const ministerios = secretaria || liderDe.length > 0
  return { visitantes, secretaria, ministerios, admin: papel === 'admin', equipe: visitantes || ministerios }
}

export function useAcessos(): Acessos {
  const { perfil, liderDe } = useAuth()
  return calcularAcessos(perfil, liderDe)
}
