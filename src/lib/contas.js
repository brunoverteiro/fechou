import { dataNoMes, hoje, mesAtual, paraTexto, somaMes } from './dinheiro'
import { faturaDe, fechaEm, venceEm } from './cartoes'
import { lerCategorias, SEM_CATEGORIA } from './categorias'

/* Tipos de item guardados no banco (campo kind):
   tx   = lançamento (type "out" gasto, "in" receita). Parcela tem g, n e of; pg = já foi paga
   fix  = conta que se repete todo mês; pm = meses já pagos, skip = meses pulados
   debt = dívida; cada pagamento é um tx com o campo debt
   cat  = categoria alterada ou criada
   card = cartão de crédito. No tx, card é o cartão e fat o mês da fatura; na fix, fat é quantos meses depois a fatura vence */
export const estaPaga = (fixa, mes) => (fixa.pm || []).includes(mes)

// Lançamento que precisa ser marcado como pago: parcela, ou gasto cadastrado com data futura.
export function pagavel(x) {
  if (x.kind !== 'tx' || x.type !== 'out' || x.debt || x.card) return false // compra no cartão é paga pela fatura
  if ('pg' in x) return true
  const criado = x.at > 1e12 ? paraTexto(new Date(x.at)) : null
  if (!criado) return x.date > hoje()
  return x.of ? x.date >= criado : x.date > criado
}
export function emAberto(x, mes) {
  if (x.kind === 'par') return true
  if (x.type !== 'out') return false
  if (x.kind === 'fix') return !estaPaga(x, x.occ || mes)
  return (!!x.card || pagavel(x)) && !x.pg
}
export const soma = (lista, tipo) => lista.reduce((s, x) => s + (x.type === tipo ? x.cents : 0), 0)

export function montarVisao(itens) {
  const cats = lerCategorias(itens)
  const porMes = {}
  const fixas = []
  const dividas = []
  const pagoEm = {} // total pago de cada dívida
  const cartoes = {}
  const compras = {} // compras no cartão pelo mês em que foram feitas
  for (const id in itens) if (itens[id].kind === 'card') cartoes[id] = { ...itens[id], id }
  for (const id in itens) {
    const d = { ...itens[id], id }
    if (d.card && !cartoes[d.card]) delete d.card
    if (d.kind === 'fix') fixas.push(d)
    else if (d.kind === 'debt') dividas.push(d)
    else if (d.kind === 'tx') {
      const mes = d.date.slice(0, 7)
      if (d.card) {
        d.fatura = d.fat
        ;(compras[mes] ??= []).push(d)
      }
      ;(porMes[d.fatura || mes] ??= []).push(d)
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

  // A conta mensal f no mês, ou null se ela não existe nele. occ é o mês da conta; no cartão, a fatura pode ser de outro mês.
  const ocorre = (f, mes) =>
    f.start <= mes && (!f.end || mes <= f.end) && !(f.skip || []).includes(mes)
      ? { ...f, occ: mes, dia: f.day, date: dataNoMes(mes, f.day), ...(f.card ? { fatura: somaMes(mes, f.fat) } : {}) }
      : null
  const fixasEm = (mes) => fixas.map((f) => ocorre(f, mes)).filter(Boolean)
  const comprasEm = (mes) => [...(compras[mes] || []), ...fixasEm(mes).filter((x) => x.card)]

  // Tudo que conta no mês. Compra no cartão conta no mês em que a fatura vence.
  const guardado = {}
  function doMes(mes) {
    return (guardado[mes] ??= [
      ...(porMes[mes] || []),
      ...dividas
        .map((d) => ({ kind: 'par', id: d.id, type: 'out', cents: parcelaDo(d, mes), cat: 'c-dividas', desc: d.name, pay: '', dia: d.day, date: dataNoMes(mes, d.day || 31), at: d.at }))
        .filter((x) => x.cents),
      ...fixas.map((f) => ocorre(f, f.card ? somaMes(mes, -f.fat) : mes)).filter(Boolean),
    ].sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0)))
  }

  function fatura(id, mes) {
    const cartao = cartoes[id]
    const l = doMes(mes).filter((x) => x.card === id)
    const total = soma(l, 'out')
    return { kind: 'fat', type: 'out', id, mes, cartao, desc: `Fatura ${cartao.name}`, date: venceEm(cartao, mes), fecha: fechaEm(cartao, mes), itens: l, total, cents: total, falta: soma(l.filter((x) => emAberto(x)), 'out') }
  }
  const faturasDo = (mes) => Object.keys(cartoes).map((id) => fatura(id, mes)).filter((f) => f.itens.length)

  // A primeira fatura com algo a pagar; sem nenhuma, a que está recebendo compras hoje.
  function faturaAtual(id) {
    const aberta = faturaDe(cartoes[id], hoje())
    const meses = [
      aberta,
      ...Object.keys(porMes).filter((m) => porMes[m].some((x) => x.card === id && !x.pg)),
      ...fixas.filter((f) => f.card === id).map((f) => somaMes(f.start, f.fat)),
    ].sort()
    for (let m = meses[0]; m <= meses.at(-1); m = somaMes(m, 1)) {
      const f = fatura(id, m)
      if (f.falta) return f
    }
    return fatura(id, aberta)
  }

  // Quanto do limite está ocupado: compras em aberto, com as parcelas que ainda vão vencer.
  function usado(id) {
    let total = soma(Object.values(porMes).flat().filter((x) => x.card === id && !x.pg), 'out')
    for (const f of fixas) {
      if (f.card !== id) continue
      for (let m = f.start; m <= mesAtual(); m = somaMes(m, 1)) {
        const x = ocorre(f, m)
        if (x && x.date <= hoje() && emAberto(x)) total += x.cents
      }
    }
    return total
  }

  // As compras de cada cartão viram uma linha só, a fatura.
  const abertasDo = (mes) =>
    [...doMes(mes).filter((x) => !x.card && emAberto(x, mes)).map((x) => ({ ...x, mes })), ...faturasDo(mes).filter((f) => f.falta).map((f) => ({ ...f, cents: f.falta }))]
      .sort((a, b) => a.date.localeCompare(b.date))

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
    cats, dividas, fixas, parcelados, situacao, pagoNoMes, parcelaDo, previsao, doMes, fixasEm, comprasEm,
    cartoes, fatura, faturasDo, faturaAtual, usado,
    vazio: !Object.values(itens).some((d) => d.kind !== 'cat' && d.kind !== 'card'),
    mesesComDados: Object.keys(porMes),
    categoria: (id) => cats[id] || SEM_CATEGORIA,
    pagamentos: (id) => Object.values(porMes).flat().filter((x) => x.debt === id).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at),
    abertasDo, proximas,
  }
}
