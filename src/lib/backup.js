import { venceEm } from './cartoes'
import { emAberto, pagavel } from './contas'
import { mesAtual, somaMes } from './dinheiro'

const MARCA = 'controle-de-gastos-v1'

export function baixar(nome, texto) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([texto]))
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export const textoBackup = (itens) => JSON.stringify({ app: MARCA, data: itens })

export function textoPlanilha(visao) {
  const celula = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@]/.test(s)) s = "'" + s // impede que a planilha leia o texto como fórmula
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const meses = new Set(visao.mesesComDados)
  for (const f of visao.fixas) for (let m = f.start; m <= (f.end && f.end < mesAtual() ? f.end : mesAtual()); m = somaMes(m, 1)) meses.add(m)
  const linhas = [['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor', 'Pagamento', 'Parcela', 'Situação', 'Vencimento da fatura']]
  for (const m of [...meses].sort())
    for (const x of visao.doMes(m).filter((x) => x.kind !== 'par').reverse())
      linhas.push([
        x.date.split('-').reverse().join('/'), x.type === 'in' ? 'Receita' : 'Gasto', visao.categoria(x.cat).name, x.desc,
        (x.cents / 100).toFixed(2).replace('.', ','), x.card ? `${x.pay} ${visao.cartoes[x.card].name}` : x.pay, x.of ? `${x.n} de ${x.of}` : '', (x.kind === 'fix' && x.type === 'out') || x.card || pagavel(x) ? (emAberto(x, m) ? 'A pagar' : 'Paga') : '',
        x.card ? venceEm(visao.cartoes[x.card], m).split('-').reverse().join('/') : '',
      ])
  return '\ufeff' + linhas.map((l) => l.map(celula).join(';')).join('\r\n')
}

// Lê um backup daqui ou da versão antiga e descarta o que não reconhece.
export function lerBackup(texto) {
  const j = JSON.parse(texto)
  if (j?.app !== MARCA || !j.data) throw new Error('arquivo desconhecido')
  const mes = /^\d{4}-\d{2}$/
  const meses = (l) => (Array.isArray(l) ? l.filter((m) => mes.test(m)) : [])
  const saida = {}
  for (const id in j.data) {
    const d = j.data[id]
    if (!/^[tfcdk]-[\w-]{1,60}$/.test(id) || !d) continue
    if (d.kind === 'debt') {
      if (Number(d.total) > 0 && mes.test(d.start))
        saida[id] = { kind: 'debt', name: String(d.name).slice(0, 60), total: +d.total, paid0: +d.paid0 || 0, parc: +d.parc || 0, day: +d.day || 0, start: d.start, closed: !!d.closed, at: +d.at || 0 }
      continue
    }
    const dia = (v) => Math.min(31, Math.max(1, Math.round(+v) || 1))
    if (d.kind === 'card') {
      saida[id] = { kind: 'card', name: String(d.name).slice(0, 30), fecha: dia(d.fecha), vence: dia(d.vence), limit: +d.limit || 0, cor: String(d.cor || 'cinza').slice(0, 20), off: !!d.off, at: +d.at || 0 }
      continue
    }
    if (d.type !== 'in' && d.type !== 'out') continue
    if (d.kind === 'cat') {
      saida[id] = { kind: 'cat', name: String(d.name).slice(0, 30), type: d.type, limit: +d.limit || 0, off: !!d.off }
      if (d.icone) Object.assign(saida[id], { icone: String(d.icone).slice(0, 20), cor: String(d.cor || 'cinza').slice(0, 20) })
      continue
    }
    if (!(Number.isSafeInteger(d.cents) && d.cents > 0)) continue
    const base = { kind: d.kind, type: d.type, cents: d.cents, cat: String(d.cat), desc: String(d.desc || '').slice(0, 80), pay: String(d.pay || '').slice(0, 20), at: +d.at || 0 }
    if (d.card && (d.kind === 'fix' ? [0, 1, 2].includes(d.fat) : mes.test(d.fat))) Object.assign(base, { card: String(d.card), fat: d.fat })
    if (d.kind === 'tx' && /^\d{4}-\d{2}-\d{2}$/.test(d.date))
      saida[id] = { ...base, date: d.date, ...(d.of ? { g: String(d.g), n: +d.n, of: +d.of } : {}), ...(d.debt ? { debt: String(d.debt) } : {}), ...(d.q ? { q: true } : {}), ...('pg' in d ? { pg: !!d.pg } : {}) }
    else if (d.kind === 'fix' && mes.test(d.start))
      saida[id] = { ...base, start: d.start, day: +d.day || 1, ...(mes.test(d.end || '') ? { end: d.end } : {}), skip: meses(d.skip), pm: meses(d.pm) }
  }
  return saida
}
