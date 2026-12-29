import { dataNoMes, mesAtual, somaMes } from './dinheiro'
import { lerCategorias, SEM_CATEGORIA } from './categorias'

/* Tipos de item guardados no banco (campo kind):
   tx   = lançamento (type "out" gasto, "in" receita)
   fix  = conta que se repete todo mês; pm = meses já pagos, skip = meses pulados
   debt = dívida; cada pagamento é um tx com o campo debt
   cat  = categoria alterada ou criada */
export const estaPaga = (fixa, mes) => (fixa.pm || []).includes(mes)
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

  return {
    cats, dividas, fixas, situacao, pagoNoMes, parcelaDo, previsao, doMes,
    vazio: !Object.values(itens).some((d) => d.kind !== 'cat'),
    mesesComDados: Object.keys(porMes),
    categoria: (id) => cats[id] || SEM_CATEGORIA,
    pagamentos: (id) => Object.values(porMes).flat().filter((x) => x.debt === id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at),
    aPagar: (mes) => (mes < mesAtual() ? [] : doMes(mes).filter((x) => x.kind === 'par' || (x.kind === 'fix' && x.type === 'out' && !estaPaga(x, mes)))).slice().sort((a, b) => a.date.localeCompare(b.date)),
  }
}
