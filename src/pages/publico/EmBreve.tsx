import { Link, useParams } from 'react-router-dom'
import Publica from './Publica'

const TEXTOS: Record<string, { titulo: string; texto: string }> = {
  agenda: { titulo: 'Agenda', texto: 'Aqui vão aparecer os cultos, ensaios, reuniões e eventos da igreja.' },
  avisos: { titulo: 'Avisos', texto: 'Aqui vão aparecer os comunicados da igreja, com aviso no celular.' },
  oracao: { titulo: 'Pedir oração', texto: 'Aqui você vai poder enviar um pedido de oração e escolher quem pode ver: a igreja, os intercessores ou só o pastor.' },
  devocional: { titulo: 'Devocional', texto: 'Aqui vão aparecer devocionais e planos de leitura da Bíblia.' },
  'escola-biblica': { titulo: 'Escola bíblica', texto: 'Aqui vão aparecer as turmas, os professores e as aulas da Escola bíblica.' },
  contribuir: { titulo: 'Contribuir', texto: 'Aqui vão aparecer o QR Code e a chave Pix da igreja para dízimos e ofertas.' },
  instagram: { titulo: 'Instagram', texto: 'O link do Instagram da igreja vai entrar aqui.' },
  facebook: { titulo: 'Facebook', texto: 'O link do Facebook da igreja vai entrar aqui.' },
  youtube: { titulo: 'YouTube', texto: 'O link do canal da igreja no YouTube vai entrar aqui.' },
}

export default function EmBreve() {
  const { id = '' } = useParams()
  const t = TEXTOS[id] ?? { titulo: 'Em breve', texto: 'Esta parte do app está sendo preparada.' }
  return (
    <Publica titulo={t.titulo}>
      <section className="painel-bloco centro em-breve">
        <span className="em-breve-icone" aria-hidden="true">
          🚧
        </span>
        <h2>Em breve</h2>
        <p>{t.texto}</p>
        <Link to="/" className="botao principal grande">
          Voltar ao início
        </Link>
      </section>
    </Publica>
  )
}
