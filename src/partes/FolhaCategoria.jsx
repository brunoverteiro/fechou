import { useState } from 'react'
import { salvarCategoria } from '../lib/acoes'
import { ICONES } from '../lib/categorias'
import { useApp } from './contexto'
import { Botao, Campo, CampoValor, EscolhaCor, Folha, Selo } from './ui'

export default function FolhaCategoria({ id, tipoCat, aoFechar }) {
  const { visao, salvar } = useApp()
  const [c, setC] = useState(() => visao.cats[id] || { name: '', type: tipoCat, limit: 0, icone: 'pacote', cor: 'azul' })
  const [erro, setErro] = useState('')
  const muda = (m) => { setC((a) => ({ ...a, ...m })); setErro('') }
  function gravar(e) {
    e.preventDefault()
    if (!c.name.trim()) return setErro('Dê um nome para a categoria.')
    aoFechar()
    salvar(salvarCategoria({ ...c, name: c.name.trim() }))
  }
  return (
    <Folha titulo={id ? 'Editar categoria' : 'Nova categoria'} aoFechar={aoFechar}>
      <form className="grid gap-5" noValidate onSubmit={gravar}>
        <div className="flex items-end gap-3">
          <Selo icone={c.icone} cor={c.cor} tamanho={48} />
          <div className="flex-1"><Campo rotulo="Nome" value={c.name} onChange={(e) => muda({ name: e.target.value })} maxLength={30} autoComplete="off" autoFocus={!id} id="cat-nome" /></div>
        </div>
        {c.type === 'out' && <CampoValor rotulo="Limite por mês" valor={c.limit} aoMudar={(limit) => muda({ limit })} placeholder="Sem limite" id="cat-limite" />}
        <EscolhaCor valor={c.cor} aoMudar={(cor) => muda({ cor })} />
        <fieldset>
          <legend className="mb-2 text-[15px] font-medium">Ícone</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-1">
            {Object.entries(ICONES).map(([k, I]) => (
              <button key={k} type="button" aria-label={k} aria-pressed={c.icone === k} onClick={() => muda({ icone: k })} className={`grid h-12 place-items-center rounded-2xl ${c.icone === k ? 'bg-marca text-sobre-marca' : 'hover:bg-suave'}`}><I size={22} /></button>
            ))}
          </div>
        </fieldset>
        {erro && <p role="alert" className="font-medium text-ruim">{erro}</p>}
        <div className="grid gap-2">
          <Botao type="submit" className="min-h-14 text-lg">Salvar</Botao>
          {id && <Botao estilo="perigo" onClick={() => { aoFechar(); salvar(salvarCategoria({ ...visao.cats[id], off: true })) }}>Remover categoria</Botao>}
        </div>
        {id && <p className="text-sm text-fraco">Ao remover, o que já foi lançado nela continua.</p>}
      </form>
    </Folha>
  )
}
