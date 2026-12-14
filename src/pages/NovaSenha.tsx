import { useState, type FormEvent } from 'react'
import { supabase, traduzErro } from '../lib/supabase'

export default function NovaSenha() {
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setOcupado(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    setOcupado(false)
    if (error) return setErro(traduzErro(error.message))
    // Recarrega para sair do modo de recuperação de senha
    window.location.hash = '#/'
    window.location.reload()
  }

  return (
    <main className="publico">
      <section className="cartao">
        <h1>Criar nova senha</h1>
        <form onSubmit={salvar}>
          <label>
            Nova senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} minLength={6} required />
          </label>
          {erro && <p className="erro">{erro}</p>}
          <button className="botao principal grande" disabled={ocupado}>
            Salvar senha
          </button>
        </form>
      </section>
    </main>
  )
}
