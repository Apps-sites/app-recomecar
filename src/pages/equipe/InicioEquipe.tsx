import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bloco, Voltar } from '../../components/Blocos'
import { useAcessos, useAuth } from '../../lib/auth'
import { diasParaAniversario } from '../../lib/datas'
import { usePedidosDeAcesso } from '../../lib/pedidos'
import { supabase, type Ministerio, type Pessoa, type Visitante } from '../../lib/supabase'
import { atrasado, precisaContato } from '../Painel'
import { pessoasQueVejo } from './Aniversarios'

export default function InicioEquipe() {
  const { liderDe } = useAuth()
  const acessos = useAcessos()
  const pedidos = usePedidosDeAcesso()
  const [visitantes, setVisitantes] = useState<Visitante[]>([])
  const [pessoas, setPessoas] = useState<Pessoa[]>([])
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])

  useEffect(() => {
    let ativo = true
    ;(async () => {
      const [v, m, p] = await Promise.all([
        acessos.visitantes ? supabase.from('visitantes').select('*').limit(1000) : Promise.resolve({ data: [] }),
        supabase.from('ministerios').select('*').order('ordem'),
        acessos.ministerios ? pessoasQueVejo(acessos.secretaria, liderDe) : Promise.resolve([] as Pessoa[]),
      ])
      if (!ativo) return
      setVisitantes((v.data as Visitante[]) ?? [])
      setMinisterios((m.data as Ministerio[]) ?? [])
      setPessoas(p)
    })()
    return () => {
      ativo = false
    }
  }, [acessos.visitantes, acessos.ministerios, acessos.secretaria, liderDe])

  const aguardando = visitantes.filter(precisaContato).length
  const atrasados = visitantes.filter(atrasado).length
  const aniversariantes = pessoas.filter((p) => p.nascimento && diasParaAniversario(p.nascimento) <= 7).length
  const meusMinisterios = ministerios.filter((m) => liderDe.includes(m.id)).map((m) => m.nome)

  return (
    <div className="tela">
      <Voltar para="/" texto="Página inicial" />
      <section className="saudacao">
        <h1>Área da equipe</h1>
        <p>Escolha o que você quer fazer.</p>
      </section>

      {pedidos > 0 && (
        <Link to="/equipe/acessos" className="alerta-pedidos">
          <strong>{pedidos === 1 ? '1 pessoa pediu' : `${pedidos} pessoas pediram`} acesso ao app</strong>
          <span>Toque para autorizar →</span>
        </Link>
      )}

      <div className="blocos">
        {acessos.visitantes && (
          <Bloco
            para="/equipe/visitantes"
            icone="👋"
            titulo="Visitantes"
            texto={
              aguardando
                ? `${aguardando} aguardando contato${atrasados ? ` · ${atrasados} atrasado${atrasados > 1 ? 's' : ''}` : ''}`
                : 'Todos receberam contato ✓'
            }
            destaque={atrasados > 0}
          />
        )}
        {acessos.secretaria && <Bloco para="/equipe/pessoas" icone="📇" titulo="Pessoas e famílias" texto={`${pessoas.length} cadastradas`} />}
        {acessos.ministerios && (
          <Bloco
            para="/equipe/ministerios"
            icone="🙌"
            titulo={acessos.secretaria ? 'Ministérios' : 'Minha equipe'}
            texto={acessos.secretaria ? `${ministerios.length} ministérios, líderes e equipes` : meusMinisterios.join(', ')}
          />
        )}
        {acessos.ministerios && (
          <Bloco
            para="/equipe/aniversarios"
            icone="🎂"
            titulo="Aniversários"
            texto={aniversariantes ? `${aniversariantes} nos próximos 7 dias` : 'Ninguém nos próximos 7 dias'}
          />
        )}
        {acessos.visitantes && <Bloco para="/equipe/qrcode" icone="🔳" titulo="QR Code da recepção" texto="Para imprimir e colocar na entrada" />}
        {acessos.admin && (
          <Bloco
            para="/equipe/acessos"
            icone="🔑"
            titulo="Acessos ao app"
            texto={pedidos ? `${pedidos} aguardando autorização` : 'Quem pode entrar e o que vê'}
            destaque={pedidos > 0}
          />
        )}
      </div>
    </div>
  )
}
