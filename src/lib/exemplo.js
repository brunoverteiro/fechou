import { faturaDe, venceEm } from './cartoes'
import { dataNoMes, diaDe, difMes, hoje, mesAtual, somaMes } from './dinheiro'

// Dados inventados para a demonstração. Nada disto vai para o banco.
export function dadosDeExemplo() {
  const d = {}
  const atual = mesAtual()
  const dia = diaDe(hoje())
  let k = 0
  const cartao = { kind: 'card', name: 'Cartão principal', fecha: 3, vence: 10, limit: 300000, cor: 'violeta', off: false, at: 1 }
  d['k-ex1'] = cartao
  const noCartao = (pay, date) => {
    if (pay !== 'Crédito') return {}
    const fat = faturaDe(cartao, date)
    return { card: 'k-ex1', fat, pg: venceEm(cartao, fat) < hoje() }
  }
  const tx = (m, dd, type, cat, cents, desc, pay, extra) => {
    if (m === atual && dd > dia) return
    d[`t-ex${++k}`] = { kind: 'tx', type, cat: `c-${cat}`, cents: Math.round(cents), desc, pay, date: dataNoMes(m, dd), at: k, ...noCartao(pay, dataNoMes(m, dd)), ...extra }
  }
  const fixa = (dd, type, cat, cents, desc, pay, atrasada) => {
    const pm = [-5, -4, -3, -2, -1].map((i) => somaMes(atual, i))
    if (dd <= dia && !atrasada) pm.push(atual)
    d[`f-ex${++k}`] = { kind: 'fix', type, cat: `c-${cat}`, cents, desc, pay, day: dd, start: somaMes(atual, -5), at: k, pm }
    if (pay === 'Crédito') {
      const fat = difMes(atual, faturaDe(cartao, dataNoMes(atual, dd)))
      Object.assign(d[`f-ex${k}`], { card: 'k-ex1', fat, pm: pm.filter((m) => venceEm(cartao, somaMes(m, fat)) < hoje()) })
    }
  }
  fixa(5, 'in', 'salario', 320000, 'Salário', 'Pix')
  fixa(8, 'out', 'moradia', 95000, 'Aluguel', 'Boleto')
  fixa(12, 'out', 'contas', 9990, 'Internet', 'Boleto')
  fixa(15, 'out', 'assinaturas', 3490, 'Streaming', 'Crédito', true)
  fixa(30, 'out', 'saude', 8990, 'Academia', 'Débito')
  ;[0, 38, -25, 60, 15, 82].forEach((n, i) => {
    const m = somaMes(atual, i - 5)
    const a = n * 100
    tx(m, 2, 'out', 'mercado', 31240 + a, 'Compra do mês', 'Débito')
    tx(m, 9, 'out', 'transporte', 16000 + a / 2, 'Combustível', 'Crédito')
    tx(m, 14, 'out', 'contas', 14380 + a / 3, 'Conta de luz', 'Boleto')
    tx(m, 16, 'in', 'servicos', 45000 + a * 4, 'Manutenção de rede', 'Pix')
    tx(m, 17, 'out', 'mercado', 18790 + a, 'Compra da semana', 'Débito')
    tx(m, 19, 'out', 'lanche', 7450 + a / 2, 'Pizza', 'Crédito')
    tx(m, 21, 'out', 'lazer', 5200 + a / 4, 'Cinema', 'Pix')
    tx(m, 24, 'out', 'lanche', 11680 + a, 'Churrasco', 'Pix')
  })
  for (let i = 1; i <= 10; i++)
    d[`t-exp${i}`] = { kind: 'tx', type: 'out', cat: 'c-educacao', cents: 18990, desc: 'Notebook', pay: 'Crédito', date: dataNoMes(somaMes(atual, i - 4), 10), g: 'exp', n: i, of: 10, at: i, ...noCartao('Crédito', dataNoMes(somaMes(atual, i - 4), 10)) }
  const divida = (id, name, total, parc, day, meses, pagas) => {
    d[`d-${id}`] = { kind: 'debt', name, total, paid0: 0, parc, day, start: somaMes(atual, -meses), closed: false, at: ++k }
    for (const [i, dd, v] of pagas) tx(somaMes(atual, i), dd, 'out', 'dividas', v, name, 'Pix', { debt: `d-${id}` })
  }
  divida('ex1', 'Cartão da loja', 150000, 25000, 31, 3, [[-3, 27, 25000], [-2, 27, 25000], [-1, 27, 25000]])
  divida('ex2', 'Empréstimo pessoal', 80000, 0, 0, 1, [[-1, 6, 15000], [0, 1, 10000]])
  divida('ex3', 'Conserto da moto', 40000, 20000, 10, 5, [[-5, 10, 20000], [-4, 10, 20000]])
  for (const [id, name, limit] of [['mercado', 'Mercado', 70000], ['lanche', 'Restaurante e lanche', 18000], ['transporte', 'Transporte', 25000]])
    d[`c-${id}`] = { kind: 'cat', type: 'out', name, limit, off: false }
  return d
}
