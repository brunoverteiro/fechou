import { faturaDe, venceEm } from './cartoes'
import { dataNoMes, diaDe, difMes, hoje, mesAtual, moeda, nomeMes, novoId, somaMes } from './dinheiro'

/* Cada ação devolve { ch, msg }: ch são as mudanças { id: item novo, ou null para apagar }. */
export const PARCELAS_MAX = 72
export const parcelas = (n) => Math.min(PARCELAS_MAX, Math.max(2, Math.round(Number(n)) || 2))

// Põe ou tira o lançamento da fatura fat do cartão. Compra de fatura que já venceu entra como paga.
function naFatura(tx, cartao, fat) {
  const { card, fat: antes, ...resto } = tx
  if (!cartao) {
    if (card) delete resto.pg
    return resto
  }
  const mesma = card === cartao.id && antes === fat
  return { ...resto, card: cartao.id, fat, pg: mesma ? !!tx.pg : venceEm(cartao, fat) < hoje() }
}
// O mesmo para a conta mensal, que guarda só quantos meses depois a fatura vence.
function mensalNaFatura(fixa, cartao, desloca, cartaoAntes) {
  if (!cartao) return fixa
  const pm = new Set(fixa.pm)
  if (cartaoAntes !== cartao.id) for (let m = fixa.start; venceEm(cartao, somaMes(m, desloca)) < hoje(); m = somaMes(m, 1)) pm.add(m)
  return { ...fixa, card: cartao.id, fat: desloca, ...(pm.size ? { pm: [...pm].sort() } : {}) }
}

/* data, repete e vezes vêm do formulário. cartao e fat só existem em compra no crédito. */
export function criarLancamento({ data, repete, vezes, cartao, fat, ...base }) {
  const mes = data.slice(0, 7)
  const dia = diaDe(data)
  const at = Date.now()
  if (repete === 'parcelado') {
    const n = parcelas(vezes)
    const p = Math.floor(base.cents / n)
    const g = novoId()
    const ch = {}
    for (let i = 0; i < n; i++)
      ch[`t-${g}-${i + 1}`] = naFatura({ kind: 'tx', ...base, cents: i ? p : base.cents - p * (n - 1), date: dataNoMes(somaMes(mes, i), dia), g, n: i + 1, of: n, at }, cartao, cartao && somaMes(fat, i))
    return { ch, msg: `${n} parcelas salvas` }
  }
  if (repete === 'mensal') return { ch: { [`f-${novoId()}`]: mensalNaFatura({ kind: 'fix', ...base, day: dia, start: mes, at }, cartao, cartao && difMes(mes, fat)) }, msg: 'Conta mensal salva' }
  return { ch: { [`t-${novoId()}`]: naFatura({ kind: 'tx', ...base, date: data, at }, cartao, fat) }, msg: base.type === 'in' ? 'Receita salva' : cartao ? `Salvo na fatura de ${nomeMes(fat)}` : 'Gasto salvo' }
}

export function editarLancamento(itens, item, { data, repete, vezes, cartao, fat, ...base }) {
  return { ch: { [item.id]: naFatura({ ...itens[item.id], ...base, date: data }, cartao, fat) }, msg: 'Alteração salva' }
}

// Conta mensal: muda só no mês aberto, ou do mês aberto em diante.
export function editarFixa(itens, item, { data, repete, vezes, cartao, fat, ...base }, mes, soEste) {
  const antes = itens[item.id]
  const at = antes.at || Date.now()
  if (soEste) {
    const tx = naFatura({ kind: 'tx', ...base, date: data, at }, cartao, fat)
    if (tx.type === 'out' && (antes.pm || []).includes(mes)) tx.pg = true
    return { ch: { [item.id]: { ...antes, skip: [...(antes.skip || []), mes] }, [`t-${novoId()}`]: tx }, msg: 'Alteração salva' }
  }
  let nova = { kind: 'fix', ...base, day: diaDe(data), start: mes, at }
  if (antes.end) nova.end = antes.end
  const skip = (antes.skip || []).filter((m) => m >= mes)
  const pm = (antes.pm || []).filter((m) => m >= mes)
  if (skip.length) nova.skip = skip
  if (pm.length) nova.pm = pm
  nova = mensalNaFatura(nova, cartao, cartao && difMes(data, fat), antes.card)
  const fim = somaMes(mes, -1)
  if (fim < antes.start) return { ch: { [item.id]: nova }, msg: 'Alteração salva' }
  return { ch: { [item.id]: { ...antes, end: fim }, [`f-${novoId()}`]: nova }, msg: 'Alteração salva' }
}

export function apagarFixa(itens, item, mes, soEste) {
  const antes = itens[item.id]
  if (soEste) return { ch: { [item.id]: { ...antes, skip: [...(antes.skip || []), mes] } }, msg: 'Apagada neste mês' }
  const fim = somaMes(mes, -1)
  return { ch: { [item.id]: fim < antes.start ? null : { ...antes, end: fim } }, msg: 'Conta mensal finalizada' }
}

export function apagarLancamento(itens, item, eProximas) {
  const ch = {}
  if (eProximas) {
    for (const id in itens) if (itens[id].g === item.g && itens[id].n >= item.n) ch[id] = null
    return { ch, msg: 'Parcelas apagadas' }
  }
  ch[item.id] = null
  // apagar o pagamento que quitou a dívida com desconto abre a dívida de novo
  if (item.q && itens[item.debt]) ch[item.debt] = { ...itens[item.debt], closed: false }
  return { ch, msg: 'Lançamento apagado' }
}

// Muda esta parcela e as próximas; o dia novo vale para os meses seguintes.
export function editarParcelas(itens, item, { data, repete, vezes, cartao, fat, ...base }) {
  const ch = {}
  for (const id in itens) {
    const x = itens[id]
    if (x.g !== item.g || x.n < item.n) continue
    ch[id] = { ...x, ...base, date: x.n === item.n ? data : dataNoMes(somaMes(data.slice(0, 7), x.n - item.n), diaDe(data)) }
    if (x.n !== item.n) x.pg === undefined ? delete ch[id].pg : (ch[id].pg = x.pg)
    ch[id] = naFatura(ch[id], cartao, cartao && somaMes(fat, x.n - item.n))
  }
  return { ch, msg: 'Parcelas atualizadas' }
}

export function alternarPaga(itens, id, mes) {
  const f = itens[id]
  if (f.kind === 'tx') return { ch: { [id]: { ...f, pg: !f.pg } }, msg: f.pg ? 'Voltou para a pagar' : f.of ? `Parcela ${f.n} de ${f.of} paga` : 'Marcado como pago' }
  const pm = f.pm || []
  const paga = pm.includes(mes)
  return { ch: { [id]: { ...f, pm: paga ? pm.filter((m) => m !== mes) : [...pm, mes] } }, msg: paga ? 'Voltou para a pagar' : 'Marcada como paga' }
}

export function pagarDivida(itens, divida, falta, { cents, data, pay, quitar }) {
  const desconto = quitar && cents < falta
  const tx = { kind: 'tx', type: 'out', cents, cat: 'c-dividas', desc: divida.name, pay, date: data, debt: divida.id, at: Date.now() }
  if (desconto) tx.q = true
  const ch = { [`t-${novoId()}`]: tx }
  if (desconto) ch[divida.id] = { ...itens[divida.id], closed: true }
  return { ch, msg: desconto || cents >= falta ? `${divida.name}: dívida quitada` : `Pagamento salvo. Faltam ${moeda(falta - cents)}` }
}

// Dívida nova com vencimento que já passou começa no mês que vem.
export const primeiroMes = (dia) => (dia && dia < diaDe(hoje()) ? somaMes(mesAtual(), 1) : mesAtual())

export function salvarDivida(itens, id, campos) {
  const antes = id ? itens[id] : null
  return {
    ch: { [id || `d-${novoId()}`]: { kind: 'debt', ...campos, start: antes?.start || primeiroMes(campos.day), closed: !!antes?.closed, at: antes?.at || Date.now() } },
    msg: antes ? 'Dívida atualizada' : 'Dívida cadastrada',
  }
}

// Paga (ou desmarca) todas as compras da fatura.
export function marcarFatura(itens, { itens: compras, cartao, mes }, paga) {
  const ch = {}
  for (const x of compras) {
    const d = ch[x.id] || itens[x.id]
    if (x.kind === 'tx') ch[x.id] = { ...d, pg: paga }
    else ch[x.id] = { ...d, pm: [...(d.pm || []).filter((m) => m !== x.occ), ...(paga ? [x.occ] : [])] }
  }
  return { ch, msg: paga ? `Fatura ${cartao.name} de ${nomeMes(mes)} paga` : 'Fatura voltou para a pagar' }
}

// Mudou o dia de fechar ou de vencer: refaz a fatura das compras que ainda não foram pagas.
export function salvarCartao(itens, id, campos) {
  const antes = itens[id]
  const novo = { kind: 'card', ...campos, off: false, at: antes?.at || Date.now() }
  const ch = { [id || `k-${novoId()}`]: novo }
  if (antes && (antes.fecha !== novo.fecha || antes.vence !== novo.vence)) {
    for (const i in itens) {
      const x = itens[i]
      if (x.card !== id) continue
      if (x.kind === 'tx' && !x.pg) {
        const ajuste = difMes(faturaDe(antes, x.date), x.fat) // a pessoa pode ter escolhido outra fatura
        ch[i] = { ...x, fat: somaMes(faturaDe(novo, x.date), ajuste) }
      } else if (x.kind === 'fix' && !(x.end < mesAtual())) {
        const de = x.start > mesAtual() ? x.start : mesAtual()
        const fat = difMes(de, faturaDe(novo, dataNoMes(de, x.day)))
        if (fat === x.fat) continue
        if (de === x.start) ch[i] = { ...x, fat }
        else {
          ch[i] = { ...x, end: somaMes(de, -1) }
          ch[`f-${novoId()}`] = { ...x, start: de, fat, pm: (x.pm || []).filter((m) => m >= de), skip: (x.skip || []).filter((m) => m >= de) }
        }
      }
    }
  }
  return { ch, msg: antes ? 'Cartão atualizado' : 'Cartão cadastrado' }
}

// Cartão com compras só sai das listas, para não perder o histórico.
export function apagarCartao(itens, id) {
  const usado = Object.values(itens).some((x) => x.card === id)
  return usado ? { ch: { [id]: { ...itens[id], off: true } }, msg: 'Cartão arquivado. As compras continuam nos meses' } : { ch: { [id]: null }, msg: 'Cartão apagado' }
}

export const salvarCategoria = (cat) => ({
  ch: { [cat.id || `c-${novoId()}`]: { kind: 'cat', name: cat.name, type: cat.type, limit: cat.limit || 0, off: !!cat.off, icone: cat.icone, cor: cat.cor } },
  msg: cat.off ? `${cat.name} removida` : 'Categoria salva',
})
