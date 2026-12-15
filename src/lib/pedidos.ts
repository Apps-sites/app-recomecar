import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import { aguardaEquipe, supabase, type Perfil } from './supabase'

const EVENTO_PEDIDOS = 'recomecar:pedidos-mudaram'

/** Avisa o contador de pedidos que algo mudou. */
export function avisarPedidosMudaram() {
  window.dispatchEvent(new Event(EVENTO_PEDIDOS))
}

/** Quantas contas aguardam autorização (só para o administrador). */
export function usePedidosDeAcesso(): number {
  const { perfil } = useAuth()
  const local = useLocation()
  const [quantos, setQuantos] = useState(0)
  const [versao, setVersao] = useState(0)
  const admin = perfil?.papel === 'admin'

  useEffect(() => {
    const atualizar = () => setVersao((v) => v + 1)
    window.addEventListener(EVENTO_PEDIDOS, atualizar)
    return () => window.removeEventListener(EVENTO_PEDIDOS, atualizar)
  }, [])

  useEffect(() => {
    if (!admin) return
    let ativo = true
    supabase
      .from('perfis')
      .select('*')
      .then(({ data }) => {
        if (ativo) setQuantos(((data as Perfil[] | null) ?? []).filter(aguardaEquipe).length)
      })
    return () => {
      ativo = false
    }
  }, [admin, local.pathname, versao])

  return admin ? quantos : 0
}
