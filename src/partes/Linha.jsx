import { estaPaga } from '../lib/contas'
import { moeda } from '../lib/dinheiro'
import { useApp } from './contexto'
import { Selo } from './ui'

// Uma linha do extrato
export default function Linha({ item }) {
  const { visao, mes, abrir } = useApp()
  const cat = visao.categoria(item.cat)
  const detalhes = [
    item.desc && cat.name,
    item.pay,
    item.of && `parcela ${item.n} de ${item.of}`,
    item.kind === 'fix' && (item.type === 'in' ? 'todo mês' : estaPaga(item, mes) ? 'paga' : 'a pagar'),
    item.kind === 'par' && 'parcela a pagar',
  ].filter(Boolean)
  const aPagar = item.kind === 'par' || (item.kind === 'fix' && item.type === 'out' && !estaPaga(item, mes))
  return (
    <button type="button" onClick={() => abrir(item.kind === 'par' ? { tipo: 'pagar', id: item.id } : { tipo: 'lancar', item })} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-suave">
      <Selo icone={cat.icone} cor={cat.cor} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{item.desc || cat.name}</span>
        <span className="block truncate text-sm text-fraco">{detalhes.join(', ')}</span>
      </span>
      <span className={`shrink-0 font-semibold ${item.type === 'in' ? 'text-bom' : aPagar ? 'text-fraco' : ''}`}>{item.type === 'in' ? '+ ' : ''}{moeda(item.cents)}</span>
    </button>
  )
}
