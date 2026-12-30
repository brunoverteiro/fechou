import { dataNoMes, diaDe, hoje, mesAtual, moeda, novoId, somaMes } from './dinheiro'

/* Cada ação devolve { ch, msg }: ch são as mudanças { id: item novo, ou null para apagar }. */
export const PARCELAS_MAX = 72
export const parcelas = (n) => Math.min(PARCELAS_MAX, Math.max(2, Math.round(Number(n)) || 2))

export function criarLancamento({ data, repete, vezes, ...base }) {
  const mes = data.slice(0, 7)
  const dia = diaDe(data)
  const at = Date.now()
  if (repete === 'parcelado') {
    const n = parcelas(vezes)
    const p = Math.floor(base.cents / n)
    const g = novoId()
    const ch = {}
    for (let i = 0; i < n; i++)
      ch[`t-${g}-${i + 1}`] = { kind: 'tx', ...base, cents: i ? p : base.cents - p * (n - 1), date: dataNoMes(somaMes(mes, i), dia), g, n: i + 1, of: n, at }
    return { ch, msg: `${n} parcelas salvas` }
  }
  if (repete === 'mensal') return { ch: { [`f-${novoId()}`]: { kind: 'fix', ...base, day: dia, start: mes, at } }, msg: 'Conta mensal salva' }
  return { ch: { [`t-${novoId()}`]: { kind: 'tx', ...base, date: data, at } }, msg: base.type === 'in' ? 'Receita salva' : 'Gasto salvo' }
}

export function editarLancamento(itens, item, { data, repete, vezes, ...base }) {
  return { ch: { [item.id]: { ...itens[item.id], ...base, date: data } }, msg: 'Alteração salva' }
}

// Conta mensal: muda só no mês aberto, ou do mês aberto em diante.
export function editarFixa(itens, item, { data, repete, vezes, ...base }, mes, soEste) {
  const antes = itens[item.id]
  const at = antes.at || Date.now()
  if (soEste)
    return { ch: { [item.id]: { ...antes, skip: [...(antes.skip || []), mes] }, [`t-${novoId()}`]: { kind: 'tx', ...base, date: data, at } }, msg: 'Alteração salva' }
  const nova = { kind: 'fix', ...base, day: diaDe(data), start: mes, at }
  if (antes.end) nova.end = antes.end
  const skip = (antes.skip || []).filter((m) => m >= mes)
  const pm = (antes.pm || []).filter((m) => m >= mes)
  if (skip.length) nova.skip = skip
  if (pm.length) nova.pm = pm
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
export function editarParcelas(itens, item, { data, repete, vezes, ...base }) {
  const ch = {}
  for (const id in itens) {
    const x = itens[id]
    if (x.g !== item.g || x.n < item.n) continue
    ch[id] = { ...x, ...base, date: x.n === item.n ? data : dataNoMes(somaMes(data.slice(0, 7), x.n - item.n), diaDe(data)) }
    if (x.n !== item.n) x.pg === undefined ? delete ch[id].pg : (ch[id].pg = x.pg)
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

export const salvarCategoria = (cat) => ({
  ch: { [cat.id || `c-${novoId()}`]: { kind: 'cat', name: cat.name, type: cat.type, limit: cat.limit || 0, off: !!cat.off, icone: cat.icone, cor: cat.cor } },
  msg: cat.off ? `${cat.name} removida` : 'Categoria salva',
})
