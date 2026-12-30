import { dataNoMes, hoje, mesAtual, paraTexto, somaMes } from './dinheiro'
import { lerCategorias, SEM_CATEGORIA } from './categorias'

/* Tipos de item guardados no banco (campo kind):
   tx   = lançamento (type "out" gasto, "in" receita). Parcela tem g, n e of; pg = já foi paga
   fix  = conta que se repete todo mês; pm = meses já pagos, skip = meses pulados
   debt = dívida; cada pagamento é um tx com o campo debt
   cat  = categoria alterada ou criada */
export const estaPaga = (fixa, mes) => (fixa.pm || []).includes(mes)

// Lançamento que precisa ser marcado como pago: parcela, ou gasto cadastrado com data futura.
export function pagavel(x) {
  if (x.kind !== 'tx' || x.type !== 'out' || x.debt) return false
  if ('pg' in x) return true
  const criado = x.at > 1e12 ? paraTexto(new Date(x.at)) : null
  if (!criado) return x.date > hoje()
  return x.of ? x.date >= criado : x.date > criado
}
export const emAberto = (x, mes) => x.kind === 'par' || (x.kind === 'fix' && x.type === 'out' && !estaPaga(x, mes)) || (pagavel(x) && !x.pg)
export const soma = (lista, tipo) => lista.reduce((s, x) => s + (x.type === tipo ? x.cents : 0), 0)

export function montarVisao(itens) {
  const cats = lerCategorias(itens)
  const porMes = {}
  const fixas = []
  const dividas = []
  const pagoEm = {} // total pago de cada dívida
  for (const id in itens) {
    const d = { ...itens[id], id }
    if (d.kind === 'fix') fixas.push(d)
    else if (d.kind === 'debt') dividas.push(d)
    else if (d.kind === 'tx') {
      ;(porMes[d.date.slice(0, 7)] ??= []).push(d)
      if (d.debt) pagoEm[d.debt] = (pagoEm[d.debt] || 0) + d.cents
    }
  }

  // A dívida fica quitada sozinha quando o que falta chega a zero.
  const situacao = (d) => {
    const pago = (d.paid0 || 0) + (pagoEm[d.id] || 0)
    const falta = Math.max(0, d.total - pago)
    return { pago, falta, quitada: !!d.closed || falta === 0 }
  }
  const pagoNoMes = (id, mes) => (porMes[mes] || []).reduce((s, x) => s + (x.debt === id ? x.cents : 0), 0)
  const inicio = (d) => (d.start > mesAtual() ? d.start : mesAtual())

  // Parcela da dívida que ainda falta pagar no mês.
  function parcelaDo(d, mes) {
    const { falta, quitada } = situacao(d)
    if (quitada || !d.parc || mes < inicio(d)) return 0
    let resto = falta
    for (let k = inicio(d); k < mes; k = somaMes(k, 1)) {
      resto -= Math.max(0, d.parc - pagoNoMes(d.id, k))
      if (resto <= 0) return 0
    }
    return Math.min(resto, Math.max(0, d.parc - pagoNoMes(d.id, mes)))
  }

  // Quantas parcelas faltam e em que mês a dívida termina.
  function previsao(d) {
    let resto = situacao(d).falta
    let k = inicio(d)
    let vezes = 0
    let fim = k
    for (let i = 0; i < 600 && resto > 0; i++, k = somaMes(k, 1)) {
      const p = Math.max(0, d.parc - pagoNoMes(d.id, k))
      if (p) { resto -= p; vezes++; fim = k }
    }
    return resto <= 0 ? { vezes, fim } : null
  }

  // Compras parceladas que ainda têm parcela em aberto.
  const grupos = {}
  for (const x of Object.values(porMes).flat()) if (x.of && x.type === 'out') (grupos[x.g] ??= []).push(x)
  const parcelados = Object.values(grupos)
    .map((l) => {
      l.sort((a, b) => a.n - b.n)
      const abertas = l.filter((x) => emAberto(x))
      return { id: l[0].g, itens: l, proxima: abertas[0], ultima: l.at(-1), pagas: l.length - abertas.length, falta: soma(abertas, 'out'), total: soma(l, 'out') }
    })
    .filter((p) => p.proxima)
    .sort((a, b) => a.proxima.date.localeCompare(b.proxima.date))

  const guardado = {}
  function doMes(mes) {
    return (guardado[mes] ??= [
      ...(porMes[mes] || []),
      ...dividas
        .map((d) => ({ kind: 'par', id: d.id, type: 'out', cents: parcelaDo(d, mes), cat: 'c-dividas', desc: d.name, pay: '', dia: d.day, date: dataNoMes(mes, d.day || 31), at: d.at }))
        .filter((x) => x.cents),
      ...fixas
        .filter((f) => f.start <= mes && (!f.end || mes <= f.end) && !(f.skip || []).includes(mes))
        .map((f) => ({ ...f, dia: f.day, date: dataNoMes(mes, f.day) })),
    ].sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0)))
  }

  const abertasDo = (mes) => doMes(mes).filter((x) => emAberto(x, mes)).map((x) => ({ ...x, mes })).sort((a, b) => a.date.localeCompare(b.date))

  // O que vence nos próximos 30 dias, mais o que ficou sem pagar no mês passado.
  function proximas() {
    const limite = new Date()
    limite.setDate(limite.getDate() + 30)
    const ate = paraTexto(limite)
    const lista = [
      ...abertasDo(somaMes(mesAtual(), -1)).filter((x) => x.kind !== 'par'),
      ...abertasDo(mesAtual()),
      ...abertasDo(somaMes(mesAtual(), 1)).filter((x) => x.date <= ate),
    ]
    return { lista, ate }
  }

  return {
    cats, dividas, fixas, parcelados, situacao, pagoNoMes, parcelaDo, previsao, doMes,
    vazio: !Object.values(itens).some((d) => d.kind !== 'cat'),
    mesesComDados: Object.keys(porMes),
    categoria: (id) => cats[id] || SEM_CATEGORIA,
    pagamentos: (id) => Object.values(porMes).flat().filter((x) => x.debt === id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at),
    abertasDo, proximas,
  }
}
