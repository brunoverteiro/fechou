import { alternarPaga } from '../lib/acoes'
import { emAberto, pagavel } from '../lib/contas'
import { moeda } from '../lib/dinheiro'
import { useApp } from './contexto'
import { Marcar, NomeEditavel, Selo } from './ui'

// Uma linha do extrato. O que precisa ser pago ganha a bolinha de marcar.
export default function Linha({ item }) {
  const { visao, itens, mes, abrir, salvar } = useApp()
  const cat = visao.categoria(item.cat)
  const nome = item.desc || cat.name
  const aberto = emAberto(item, mes)
  const marcavel = (item.kind === 'fix' && item.type === 'out') || pagavel(item)
  const detalhes = [
    marcavel && (aberto ? 'a pagar' : 'pago'),
    item.of && (marcavel ? `${item.n} de ${item.of}` : `parcela ${item.n} de ${item.of}`),
    item.kind === 'fix' && item.type === 'in' && 'todo mês',
    item.kind === 'par' && 'parcela a pagar',
    item.desc && cat.name,
    item.pay,
  ].filter(Boolean).join(', ')
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => abrir(item.kind === 'par' ? { tipo: 'pagar', id: item.id } : { tipo: 'lancar', item })} className="-ml-2 flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-suave">
        <Selo icone={cat.icone} cor={cat.cor} />
        <span className="min-w-0 flex-1">
          {item.kind === 'par' ? <span className="block truncate font-medium">{nome}</span> : <NomeEditavel>{nome}</NomeEditavel>}
          <span className="block truncate text-sm text-fraco">{detalhes[0].toUpperCase() + detalhes.slice(1)}</span>
        </span>
        <span className={`shrink-0 font-semibold ${item.type === 'in' ? 'text-bom' : aberto ? 'text-fraco' : ''}`}>{item.type === 'in' ? '+ ' : ''}{moeda(item.cents)}</span>
      </button>
      {marcavel && <Marcar marcado={!aberto} aria-label={`${nome}: pago`} onClick={() => salvar(alternarPaga(itens, item.id, mes))} />}
    </div>
  )
}
