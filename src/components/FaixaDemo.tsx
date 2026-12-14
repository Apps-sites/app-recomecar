import { MODO_DEMO } from '../config'
import { personaDemo, PERSONAS_DEMO, recomecarDemonstracao, trocarPersonaDemo } from '../lib/demo'

export default function FaixaDemo() {
  if (!MODO_DEMO) return null
  function recomecar() {
    if (!confirm('Apagar o que você testou e voltar aos dados de exemplo?')) return
    recomecarDemonstracao()
    window.location.hash = '#/'
    window.location.reload()
  }
  function verComo(id: string) {
    trocarPersonaDemo(id)
    window.location.hash = '#/membro'
    window.location.reload()
  }
  return (
    <div className="faixa-demo" role="note">
      <div>
        <strong>Modo demonstração</strong> · dados fictícios, nada é enviado
      </div>
      <div className="faixa-links">
        <label className="ver-como">
          Ver como:
          <select value={personaDemo()} onChange={(e) => verComo(e.target.value)}>
            {PERSONAS_DEMO.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        <a href="#/visitante">Cartão do visitante</a>
        <button className="link" onClick={recomecar}>
          Recomeçar
        </button>
      </div>
    </div>
  )
}
