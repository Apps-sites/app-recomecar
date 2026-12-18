import { HeartHandshake } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Carregando } from '../../components/Blocos'
import { supabase, type Ministerio } from '../../lib/supabase'
import Publica from './Publica'

export default function MinisteriosIgreja() {
  const [ministerios, setMinisterios] = useState<Ministerio[] | null>(null)

  useEffect(() => {
    let ativo = true
    supabase
      .from('ministerios')
      .select('*')
      .order('ordem')
      .then(({ data }) => {
        if (ativo) setMinisterios((data as Ministerio[]) ?? [])
      })
    return () => {
      ativo = false
    }
  }, [])

  return (
    <Publica titulo="Ministérios" subtitulo="Cada ministério é uma forma de servir a Deus e às pessoas" icone={<HeartHandshake size={30} strokeWidth={1.8} />}>
      {!ministerios && <Carregando />}
      <ul className="cartoes">
        {ministerios?.map((m) => (
          <li key={m.id} className="cartao-ministerio cartao-ministerio-publico">
            <div className="ministerio-cabeca">
              <span className="ministerio-icone" aria-hidden="true">
                {m.icone}
              </span>
              <div>
                <strong>{m.nome}</strong>
                {m.descricao && <span>{m.descricao}</span>}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Publica>
  )
}
