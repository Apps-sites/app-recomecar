import { CULTOS, HORARIOS_DE_EXEMPLO, IGREJA } from '../../config'
import { DIAS_SEMANA, horaBonita, linkComoChegar, proximoCulto } from '../../lib/cultos'
import Publica from './Publica'

export default function Cultos() {
  const proximo = proximoCulto()
  const ordem = [...CULTOS].sort((a, b) => a.dia - b.dia || a.hora.localeCompare(b.hora))
  return (
    <Publica titulo="Cultos">
      {HORARIOS_DE_EXEMPLO && <p className="aviso-exemplo">Horários de exemplo — serão trocados pelos horários reais.</p>}
      {proximo && (
        <section className="painel-bloco destaque-suave centro">
          <span className="suave">Próximo culto</span>
          <strong className="proximo-grande">{proximo.nome}</strong>
          <span className="proximo-quando">{proximo.quando}</span>
        </section>
      )}
      <ul className="cartoes">
        {ordem.map((c) => (
          <li key={`${c.dia}-${c.hora}`} className="cartao-culto">
            <div className="culto-hora">{horaBonita(c.hora)}</div>
            <div>
              <strong>{DIAS_SEMANA[c.dia]}</strong>
              <span>{c.nome}</span>
            </div>
          </li>
        ))}
      </ul>
      <section className="painel-bloco" style={{ marginTop: '1rem' }}>
        <p className="destaque-texto">{IGREJA.endereco}</p>
        <a className="botao principal grande" href={linkComoChegar(IGREJA.endereco)} target="_blank" rel="noreferrer">
          Como chegar (abrir o mapa)
        </a>
      </section>
    </Publica>
  )
}
