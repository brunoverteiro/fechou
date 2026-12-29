import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { alternarPaga, pagarDivida } from '../lib/acoes'
import { CORES } from '../lib/categorias'
import { soma } from '../lib/contas'
import { diaDe, hoje, mesAtual, moeda, nomeMes, somaMes, ultimoDia } from '../lib/dinheiro'
import { useApp } from '../partes/contexto'
import { Rosca, SeisMeses } from '../partes/graficos'
import Linha from '../partes/Linha'
import { Atalho, Barra, Botao, Cartao, Selo, Titulo, Vazio } from '../partes/ui'

export function gastosPorCategoria(visao, lista) {
  const total = {}
  for (const x of lista) if (x.type === 'out') total[x.cat] = (total[x.cat] || 0) + x.cents
  return Object.entries(total).map(([id, valor]) => ({ id, valor, nome: visao.categoria(id).name, icone: visao.categoria(id).icone, cor: visao.categoria(id).cor, limite: visao.categoria(id).limit })).sort((a, b) => b.valor - a.valor)
}

// Cartão do mês: a faixa mostra quanto de cada receita já tem destino, com as cores das categorias.
function CartaoDoMes({ entrou, gastou, partes }) {
  const { mes } = useApp()
  const sobra = entrou - gastou
  const soGastos = !entrou && gastou > 0
  const futuro = mes > mesAtual()
  const dias = ultimoDia(mes) - diaDe(hoje()) + 1
  const base = Math.max(entrou, gastou, 1)
  const titulo = soGastos ? (futuro ? 'Previsto no mês' : 'Gasto no mês') : sobra < 0 ? 'Faltou no mês' : futuro ? 'Deve sobrar no mês' : 'Sobrou no mês'
  let dica = ''
  if (soGastos) dica = 'Lance também o que você recebe para ver quanto sobra.'
  else if (mes === mesAtual() && sobra > 0) dica = dias === 1 ? 'Hoje é o último dia do mês.' : `Dá para gastar ${moeda(Math.floor(sobra / dias))} por dia até o fim do mês.`
  else if (sobra < 0) dica = 'Os gastos passaram do que entrou.'
  return (
    <section className="rounded-[28px] p-5 text-sobre-mes sm:p-7" style={{ background: 'var(--mes)' }} aria-label="Resumo do mês">
      <p className="text-sobre-mes/90">{titulo}</p>
      <p className="text-[clamp(2.4rem,11vw,3.5rem)] leading-tight font-semibold tracking-tight" id="saldo">{moeda(Math.abs(soGastos ? gastou : sobra))}</p>
      <div className="mt-4 flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-sobre-mes/20" aria-hidden="true">
        {partes.map((p) => <i key={p.id} style={{ width: `${(p.valor / base) * 100}%`, background: `color-mix(in oklab, ${CORES[p.cor] || CORES.cinza} var(--mes-forca), white)` }} />)}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[[ArrowDownLeft, 'Entrou', entrou], [ArrowUpRight, 'Gastos', gastou]].map(([I, t, v]) => (
          <div key={t} className="flex items-center gap-2.5">
            <span className="hidden size-10 shrink-0 place-items-center rounded-full bg-sobre-mes/12 min-[380px]:grid"><I size={20} aria-hidden="true" /></span>
            <span className="grid leading-tight"><span className="text-sm text-sobre-mes/90">{t}</span><b className="text-lg font-semibold tracking-tight">{moeda(v)}</b></span>
          </div>
        ))}
      </div>
      {dica && <p className="mt-4 text-[15px] text-sobre-mes/90">{dica}</p>}
    </section>
  )
}

function APagar({ lista }) {
  const { visao, itens, mes, ir, salvar, abrir } = useApp()
  const total = soma(lista, 'out')
  const hj = hoje()
  function pagar(x) {
    if (x.kind === 'fix') return salvar(alternarPaga(itens, x.id, mes))
    if (mes !== mesAtual()) return abrir({ tipo: 'pagar', id: x.id })
    const d = visao.dividas.find((y) => y.id === x.id)
    salvar(pagarDivida(itens, d, visao.situacao(d).falta, { cents: x.cents, data: hj, pay: visao.pagamentos(d.id)[0]?.pay || 'Pix' }))
  }
  return (
    <Cartao>
      <Titulo acao={<Atalho onClick={() => ir('contas')}>Ver contas</Atalho>}>A pagar: {moeda(total)}</Titulo>
      <ul className="grid gap-3">
        {lista.slice(0, 4).map((x) => {
          const c = visao.categoria(x.cat)
          const venceu = x.date < hj && x.dia
          return (
            <li key={x.id} className="flex items-center gap-3">
              <Selo icone={c.icone} cor={c.cor} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{x.desc || c.name}</span>
                <span className={`block text-sm ${venceu ? 'font-medium text-ruim' : 'text-fraco'}`}>{moeda(x.cents)}{x.dia ? `, ${venceu ? 'venceu' : 'vence'} dia ${diaDe(x.date)}` : ' neste mês'}</span>
              </span>
              <Botao estilo="leve" className="min-h-11 px-4 text-[15px]" onClick={() => pagar(x)}>Paguei</Botao>
            </li>
          )
        })}
      </ul>
      {lista.length > 4 && <p className="mt-3 text-sm text-fraco">E mais {lista.length - 4} em Contas.</p>}
    </Cartao>
  )
}

export default function Inicio() {
  const { visao, mes, setMes, ir, abrir, demo, verExemplo, verCategoria } = useApp()
  const lista = visao.doMes(mes)
  const entrou = soma(lista, 'in')
  const gastou = soma(lista, 'out')
  const partes = gastosPorCategoria(visao, lista)
  const aPagar = visao.aPagar(mes)
  const meses = [-5, -4, -3, -2, -1, 0].map((k) => somaMes(mes, k)).map((m) => ({ mes: m, entrou: soma(visao.doMes(m), 'in'), gastou: soma(visao.doMes(m), 'out') }))
  const temHistorico = meses.some((m) => m.entrou || m.gastou)

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
      {/* no celular as duas colunas viram uma só, na ordem dos números order-* */}
      <div className="contents lg:grid lg:grid-cols-1 lg:gap-5">
        <CartaoDoMes entrou={entrou} gastou={gastou} partes={partes} />
        {visao.vazio && !demo && (
          <Cartao>
            <Vazio titulo="Comece pelo último gasto que você fez" texto="Digite o valor, escolha a categoria e o resumo do mês aparece aqui na hora.">
              <Botao onClick={() => abrir({ tipo: 'lancar' })}>Lançar gasto</Botao>
              <Botao estilo="leve" onClick={verExemplo}>Ver demonstração</Botao>
            </Vazio>
          </Cartao>
        )}
        {aPagar.length > 0 && <APagar lista={aPagar} />}
        {temHistorico && (
          <Cartao className="order-4 lg:order-none">
            <Titulo>Seis meses até {nomeMes(mes)}</Titulo>
            <SeisMeses meses={meses} mes={mes} aoEscolher={setMes} />
          </Cartao>
        )}
        {lista.length > 0 && (
          <Cartao className="order-5 lg:order-none">
            <Titulo acao={<Atalho onClick={() => ir('extrato')}>Ver extrato</Atalho>}>Últimos lançamentos</Titulo>
            {lista.filter((x) => x.kind !== 'par' && x.date <= (mes === mesAtual() ? hoje() : '9')).slice(0, 5).map((x) => <Linha key={x.id} item={x} />)}
          </Cartao>
        )}
      </div>
      <div className="contents lg:grid lg:grid-cols-1">
        {partes.length > 0 && (
          <Cartao className="order-3 lg:order-none">
            <Titulo>Para onde foi</Titulo>
            <Rosca partes={partes} total={gastou} />
            <div className="mt-5 grid grid-cols-1 gap-1">
              {partes.map((p) => {
                const passou = p.limite && p.valor > p.limite
                return (
                  <button key={p.id} type="button" onClick={() => verCategoria(p.id)} className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-suave">
                    <Selo icone={p.icone} cor={p.cor} />
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-3"><span className="truncate font-medium">{p.nome}</span><b className="shrink-0 font-semibold">{moeda(p.valor)}</b></span>
                      {p.limite ? (
                        <>
                          <span className="my-1 block"><Barra parte={p.valor / p.limite} cor={CORES[p.cor]} passou={passou} /></span>
                          <span className={`block text-sm ${passou ? 'font-medium text-ruim' : 'text-fraco'}`}>{passou ? `Passou ${moeda(p.valor - p.limite)} do limite` : `Restam ${moeda(p.limite - p.valor)} do limite`}</span>
                        </>
                      ) : <span className="block text-sm text-fraco">{Math.round((p.valor / gastou) * 100)}% dos gastos</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </Cartao>
        )}
      </div>
    </div>
  )
}
