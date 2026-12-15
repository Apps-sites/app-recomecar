// Perfil da equipe: foto, nome, telefone, ministérios e preferências
import { Camera, House, LogOut, Star, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Cabecalho, IconeMinisterio } from '../../components/equipe/ui'
import SeletorLetra from '../../components/SeletorLetra'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarMinisterios, reduzirFoto } from '../../lib/equipe'
import { supabase, traduzErro, type MembroMinisterio, type Ministerio } from '../../lib/supabase'

const NOME_NIVEL = { admin: 'Administrador', lider: 'Líder de ministério', servo: 'Servo' }

export default function Perfil() {
  const { perfil, pessoa, recarregarPerfil, sair } = useAuth()
  const acessos = useAcessos()
  const [nome, setNome] = useState(pessoa?.nome || perfil?.nome || '')
  const [telefone, setTelefone] = useState(perfil?.telefone ?? pessoa?.whatsapp ?? '')
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [vinculos, setVinculos] = useState<MembroMinisterio[]>([])
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [salvando, setSalvando] = useState(false)
  const arquivo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    carregarMinisterios().then(setMinisterios)
    if (pessoa)
      supabase
        .from('ministerio_membros')
        .select('*')
        .eq('pessoa_id', pessoa.id)
        .then(({ data }) => setVinculos((data as MembroMinisterio[]) ?? []))
  }, [pessoa])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOk('')
    setSalvando(true)
    const { error } = await supabase.rpc('atualizar_meu_perfil', { p_nome: nome, p_telefone: telefone })
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    setOk('Dados salvos.')
    recarregarPerfil()
  }

  async function trocarFoto(f: File | undefined) {
    if (!f) return
    setErro('')
    try {
      const foto = await reduzirFoto(f)
      const { error } = await supabase.rpc('definir_minha_foto', { p_foto: foto })
      if (error) return setErro(traduzErro(error.message))
      recarregarPerfil()
    } catch (e) {
      setErro((e as Error).message)
    }
  }

  async function tirarFoto() {
    await supabase.rpc('definir_minha_foto', { p_foto: null })
    recarregarPerfil()
  }

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho titulo="Meu perfil" voltar="/equipe" />
      <section className="eq-cartao eq-perfil-capa">
        <div className="eq-perfil-foto">
          <Avatar nome={nome || '?'} foto={perfil?.foto} tamanho="gg" />
          <button className="eq-foto-botao" onClick={() => arquivo.current?.click()} aria-label="Trocar foto">
            <Camera size={18} aria-hidden="true" />
          </button>
          <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => trocarFoto(e.target.files?.[0])} />
        </div>
        <h2>{nome}</h2>
        <span className="eq-nivel escuro">{NOME_NIVEL[acessos.nivel ?? 'servo']}</span>
        {perfil?.foto && (
          <button className="eq-link" onClick={tirarFoto}>
            <Trash2 size={14} aria-hidden="true" /> Tirar foto
          </button>
        )}
      </section>

      <form className="eq-cartao eq-form" onSubmit={salvar}>
        <h2>Meus dados</h2>
        {erro && <p className="eq-erro">{erro}</p>}
        {ok && <p className="eq-ok">{ok}</p>}
        <label className="eq-campo">
          <span>Nome completo</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} required />
        </label>
        <label className="eq-campo">
          <span>Telefone (WhatsApp)</span>
          <input type="tel" inputMode="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} maxLength={20} />
        </label>
        <label className="eq-campo">
          <span>E-mail</span>
          <input value={perfil?.email ?? ''} disabled />
        </label>
        <p className="eq-suave">Seu nível de acesso e seus ministérios são definidos pela administração.</p>
        <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
      </form>

      <section className="eq-cartao eq-form">
        <h2>Meus ministérios</h2>
        {vinculos.length === 0 ? (
          <p className="eq-suave">Você ainda não foi incluído(a) em um ministério.</p>
        ) : (
          <ul className="eq-lista-simples">
            {vinculos.map((v) => {
              const m = ministerios.find((x) => x.id === v.ministerio_id)
              return (
                <li key={v.ministerio_id}>
                  <Link to={`/equipe/ministerios/${v.ministerio_id}`} className="eq-linha">
                    <IconeMinisterio ministerio={m} />
                    <span className="eq-linha-texto">
                      <strong>{m?.nome}</strong>
                      <small>{v.funcao || 'Sem função definida'}</small>
                    </span>
                    {v.lider && (
                      <span className="eq-tag-lider">
                        <Star size={12} aria-hidden="true" /> Líder
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="eq-cartao eq-form">
        <h2>Tamanho da letra</h2>
        <SeletorLetra />
      </section>

      <div className="eq-lista">
        <Link to="/" className="eq-btn eq-btn-suave eq-btn-largo">
          <House size={18} aria-hidden="true" /> Página inicial do app
        </Link>
        <button className="eq-btn eq-btn-perigo eq-btn-largo" onClick={sair}>
          <LogOut size={18} aria-hidden="true" /> Sair
        </button>
      </div>
    </div>
  )
}
