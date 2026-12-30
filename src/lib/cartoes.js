import { dataNoMes, somaMes } from './dinheiro'

/* Cartão: { kind: 'card', name, fecha, vence, limit, cor, off }. fecha e vence são dias do mês.
   Cada fatura leva o nome do mês em que vence, e é nesse mês que a compra conta como gasto. */
export const venceEm = (c, fatura) => dataNoMes(fatura, c.vence)
export const fechaEm = (c, fatura) => dataNoMes(c.vence > c.fecha ? fatura : somaMes(fatura, -1), c.fecha)

// Compra feita no dia do fechamento já entra na fatura seguinte.
export function faturaDe(c, data) {
  const mes = data.slice(0, 7)
  const fecha = data < dataNoMes(mes, c.fecha) ? mes : somaMes(mes, 1)
  return c.vence > c.fecha ? fecha : somaMes(fecha, 1)
}
