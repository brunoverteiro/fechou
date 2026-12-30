import { alternarPaga, marcarFatura } from '../lib/acoes'
import { emAberto, pagavel } from '../lib/contas'
import { dataBR, moeda, nomeMes } from '../lib/dinheiro'
import { useApp } from './contexto'
import { Marcar, NomeEditavel, Selo } from './ui'

const LINHA = '-ml-2 flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-suave'

// Uma linha do extrato. O que precisa ser pago ganha a bolinha de marcar.
export default function Linha({ item, naFatura }) {
  const { visao, itens, mes, abrir, salvar } = useApp()
  if (item.kind === 'fat') return <LinhaFatura f={item} />
  const cat = visao.categoria(item.cat)
  const nome = item.desc || cat.name
  const noCartao = !!item.card
  const aberto = !noCartao && emAberto(item, mes)
  const marcavel = !noCartao && ((item.kind === 'fix' && item.type === 'out') || pagavel(item))
  const foraDoMes = noCartao && !naFatura && item.fatura !== mes // a compra conta no mês da fatura
  const parcela = item.of && (marcavel || noCartao ? `${item.n} de ${item.of}` : `parcela ${item.n} de ${item.of}`)
  const detalhes = (naFatura
    ? [dataBR(item.date).slice(0, 5), parcela, item.desc && cat.name]
    : noCartao
      ? [`fatura de ${nomeMes(item.fatura)}`, parcela, visao.cartoes[item.card].name, item.desc && cat.name]
      : [marcavel && (aberto ? 'a pagar' : 'pago'), parcela, item.kind === 'fix' && item.type === 'in' && 'todo mês', item.kind === 'par' && 'parcela a pagar', item.desc && cat.name, item.pay]
  ).filter(Boolean).join(', ')
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => abrir(item.kind === 'par' ? { tipo: 'pagar', id: item.id } : { tipo: 'lancar', item, mesDaConta: item.occ })} className={LINHA}>
        <Selo icone={cat.icone} cor={cat.cor} />
        <span className="min-w-0 flex-1">
          {item.kind === 'par' ? <span className="block truncate font-medium">{nome}</span> : <NomeEditavel>{nome}</NomeEditavel>}
          <span className="block truncate text-sm text-fraco">{detalhes[0].toUpperCase() + detalhes.slice(1)}</span>
        </span>
        <span className={`shrink-0 font-semibold ${item.type === 'in' ? 'text-bom' : aberto || foraDoMes ? 'text-fraco' : ''}`}>{item.type === 'in' ? '+ ' : ''}{moeda(item.cents)}</span>
      </button>
      {marcavel && <Marcar marcado={!aberto} aria-label={`${nome}: pago`} onClick={() => salvar(alternarPaga(itens, item.id, item.occ || mes))} />}
    </div>
  )
}

// A fatura inteira em uma linha; tocar mostra as compras.
function LinhaFatura({ f }) {
  const { itens, abrir, salvar } = useApp()
  const n = f.itens.length
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => abrir({ tipo: 'fatura', id: f.id, mes: f.mes })} className={LINHA}>
        <Selo icone="cartao" cor={f.cartao.cor} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{f.desc}</span>
          <span className="block truncate text-sm text-fraco">{f.falta ? 'A pagar' : 'Paga'}, {n} {n === 1 ? 'compra' : 'compras'}</span>
        </span>
        <span className={`shrink-0 font-semibold ${f.falta ? 'text-fraco' : ''}`}>{moeda(f.total)}</span>
      </button>
      <Marcar marcado={!f.falta} aria-label={`${f.desc}: paga`} onClick={() => salvar(marcarFatura(itens, f, f.falta > 0))} />
    </div>
  )
}
