// Valores ficam sempre em centavos (número inteiro), para não errar em contas com vírgula.
export const moeda = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const moedaCurta = (c) =>
  (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
export const semSimbolo = (c) => (c ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '')
export const centavos = (texto) => Number(String(texto).replace(/\D/g, '').slice(0, 11))

// Datas são textos: dia "2026-12-29" e mês "2026-12".
const dois = (n) => String(n).padStart(2, '0')
export const paraTexto = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
export const hoje = () => paraTexto(new Date())
export const mesAtual = () => hoje().slice(0, 7)
export const diaDe = (data) => Number(data.slice(8))
export const somaMes = (mes, k) => {
  const [a, m] = mes.split('-').map(Number)
  return paraTexto(new Date(a, m - 1 + k, 1)).slice(0, 7)
}
// Quantos meses de a até b
export const difMes = (a, b) => (b.slice(0, 4) - a.slice(0, 4)) * 12 + (b.slice(5, 7) - a.slice(5, 7))
export const ultimoDia = (mes) => {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m, 0).getDate()
}
export const dataNoMes = (mes, dia) => `${mes}-${dois(Math.min(dia, ultimoDia(mes)))}`
export const dataBR = (data) => data.split('-').reverse().join('/')

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const nomeMes = (mes) => MESES[Number(mes.slice(5, 7)) - 1]
export const maiuscula = (s) => s[0].toUpperCase() + s.slice(1)
export const mesEAno = (mes) => `${nomeMes(mes)} de ${mes.slice(0, 4)}`

export function nomeDia(data) {
  const ontem = new Date()
  ontem.setDate(ontem.getDate() - 1)
  const [a, m, d] = data.split('-').map(Number)
  if (data === hoje()) return `Hoje, ${d} de ${nomeMes(data)}`
  if (data === paraTexto(ontem)) return `Ontem, ${d} de ${nomeMes(data)}`
  return `${DIAS[new Date(a, m - 1, d).getDay()]}, ${d} de ${nomeMes(data)}`
}

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
