import { Link } from 'react-router-dom'
import logo from '../../assets/logo.png'
import { IGREJA } from '../../config'
import { linkComoChegar } from '../../lib/cultos'
import { linkWhatsapp } from '../../lib/whatsapp'
import Publica from './Publica'

export default function Igreja() {
  return (
    <Publica titulo="Nossa igreja">
      <section className="painel-bloco centro">
        <img src={logo} alt={IGREJA.nome} className="igreja-logo" />
        <p className="igreja-slogan">{IGREJA.slogan}</p>
        <p>
          Somos uma família que quer conhecer, acolher e cuidar de cada pessoa que chega. Seja muito bem-vindo(a)! 💚
        </p>
      </section>

      <section className="painel-bloco">
        <h2>Onde estamos</h2>
        <p className="destaque-texto">{IGREJA.endereco}</p>
        <a className="botao principal grande" href={linkComoChegar(IGREJA.endereco)} target="_blank" rel="noreferrer">
          Como chegar (abrir o mapa)
        </a>
      </section>

      <section className="painel-bloco">
        <h2>Cultos e ministérios</h2>
        <Link to="/cultos" className="botao secundario grande">
          Ver horários dos cultos
        </Link>
        <Link to="/ministerios" className="botao secundario grande">
          Conhecer os ministérios
        </Link>
      </section>

      {IGREJA.whatsapp && (
        <section className="painel-bloco">
          <h2>Fale com a gente</h2>
          <a className="botao whatsapp grande" href={linkWhatsapp(IGREJA.whatsapp, 'Olá! ')} target="_blank" rel="noreferrer">
            WhatsApp da secretaria
          </a>
        </section>
      )}

      <section className="painel-bloco destaque-suave">
        <h2>É sua primeira vez?</h2>
        <p>Deixe seu contato para a gente te conhecer melhor.</p>
        <Link to="/visitante" className="botao principal grande">
          Preencher cartão do visitante
        </Link>
      </section>
    </Publica>
  )
}
