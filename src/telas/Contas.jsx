import { ChevronDown, Pencil, Plus } from 'lucide-react'
import { alternarPaga, marcarFatura, pagarDivida } from '../lib/acoes'
import { estaPaga, soma } from '../lib/contas'
import { dataBR, diaDe, hoje, mesAtual, mesEAno, moeda, nomeMes } from '../lib/dinheiro'
import { useApp } from '../partes/contexto'
import { situacaoFatura } from '../partes/FolhaCartao'
import { Atalho, Barra, Botao, Cartao, Marcar, NomeEditavel, Selo, Titulo, Vazio } from '../partes/ui'

const Adicionar = (p) => <Atalho className="inline-flex items-center gap-1" {...p}><Plus size={18} />Adicionar</Atalho>

function Mensais() {
  const { visao, itens, mes, abrir, salvar } = useApp()
  const todas = visao.fixasEm(mes).filter((x) => x.type === 'out').sort((a, b) => a.date.localeCompare(b.date))
  const contas = todas.filter((x) => !x.card) // as do cartão são pagas junto com a fatura
  const pagas = contas.filter((x) => estaPaga(x, mes))
  const nova = () => abrir({ tipo: 'lancar', inicial: { type: 'out', repete: 'mensal' } })
  return (
    <Cartao className="order-1 lg:order-none">
      <Titulo acao={<Adicionar onClick={nova} id="nova-mensal" />}>Contas de todo mês</Titulo>
      {todas.length === 0 ? <Vazio titulo="Nenhuma conta mensal" texto="Cadastre aluguel, internet ou assinatura uma vez. A conta aparece todo mês para você marcar como paga." /> : (
        <>
          {contas.length > 0 && <Barra parte={soma(pagas, 'out') / soma(contas, 'out')} cor="var(--bom)" />}
          {contas.length > 0 && <p className="mt-2 mb-3 text-sm text-fraco">{pagas.length === contas.length ? `Fechou! ${moeda(soma(contas, 'out'))} pagos em ${nomeMes(mes)}.` : `${moeda(soma(pagas, 'out'))} pagos de ${moeda(soma(contas, 'out'))} em ${nomeMes(mes)}`}</p>}
          <ul>
            {todas.map((x) => {
              const c = visao.categoria(x.cat)
              const paga = estaPaga(x, mes)
              const venceu = !x.card && !paga && x.date < hoje() && mes === mesAtual()
              return (
                <li key={x.id} className="flex items-center gap-1">
                  <button type="button" onClick={() => abrir({ tipo: 'lancar', item: x })} className="-ml-2 flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-suave">
                    <Selo icone={c.icone} cor={c.cor} />
                    <span className="min-w-0 flex-1">
                      <NomeEditavel>{x.desc || c.name}</NomeEditavel>
                      <span className={`block text-sm ${venceu ? 'font-medium text-ruim' : 'text-fraco'}`}>{x.card ? `${visao.cartoes[x.card].name}, dia ${diaDe(x.date)}` : paga ? 'Paga' : `${venceu ? 'Venceu' : 'Vence'} dia ${diaDe(x.date)}`}</span>
                    </span>
                    <b className="shrink-0 font-semibold">{moeda(x.cents)}</b>
                  </button>
                  {x.card ? <span className="w-11 shrink-0" /> : <Marcar marcado={paga} aria-label={`${x.desc || c.name}: paga`} onClick={() => salvar(alternarPaga(itens, x.id, mes))} />}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Cartao>
  )
}

const Lapis = ({ nome, ...p }) => <button type="button" aria-label={`Editar ${nome}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-suave text-texto hover:brightness-95" {...p}><Pencil size={18} /></button>

function CartaoCredito({ c }) {
  const { visao, itens, abrir, salvar } = useApp()
  const f = visao.faturaAtual(c.id)
  const usado = visao.usado(c.id)
  const venceu = f.falta > 0 && f.date < hoje()
  const passou = c.limit > 0 && usado > c.limit
  return (
    <article className="grid gap-3 border-t border-linha py-5 first-of-type:border-0 first-of-type:pt-1 last:pb-0">
      <div className="flex items-center gap-3">
        <Selo icone="cartao" cor={c.cor} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{c.name}</h3>
          <p className="text-sm text-fraco">Fatura de {nomeMes(f.mes)}</p>
        </div>
        <Lapis nome={c.name} onClick={() => abrir({ tipo: 'cartao', id: c.id })} />
      </div>
      <p className="text-2xl leading-none font-semibold tracking-tight">{moeda(f.falta || f.total)}</p>
      <p className={`text-sm ${venceu ? 'font-medium text-ruim' : 'text-fraco'}`}>{situacaoFatura(f)}</p>
      {c.limit > 0 && (
        <div className="grid gap-1.5">
          <Barra parte={usado / c.limit} passou={passou} />
          <p className={`text-sm ${passou ? 'font-medium text-ruim' : 'text-fraco'}`}>{passou ? `Passou ${moeda(usado - c.limit)} do limite` : `${moeda(c.limit - usado)} livres do limite de ${moeda(c.limit)}`}</p>
        </div>
      )}
      <div className="grid gap-2">
        {f.falta > 0 && <Botao onClick={() => salvar(marcarFatura(itens, f, true))}>Paguei {moeda(f.falta)}</Botao>}
        <Botao estilo="leve" onClick={() => abrir({ tipo: 'fatura', id: c.id, mes: f.mes })}>Ver faturas</Botao>
      </div>
    </article>
  )
}

function Cartoes() {
  const { visao, abrir } = useApp()
  const todos = Object.values(visao.cartoes).sort((a, b) => a.at - b.at)
  const ativos = todos.filter((c) => !c.off || visao.faturaAtual(c.id).falta)
  const arquivados = todos.filter((c) => !ativos.includes(c))
  return (
    <Cartao className="order-2 lg:order-none">
      <Titulo acao={<Adicionar onClick={() => abrir({ tipo: 'cartao' })} id="novo-cartao" />}>Cartões de crédito</Titulo>
      {ativos.length === 0 && <Vazio titulo="Nenhum cartão cadastrado" texto="Cadastre os dias em que a fatura fecha e vence. Cada compra no crédito entra sozinha na fatura certa, e você paga tudo com um toque." />}
      {ativos.map((c) => <CartaoCredito key={c.id} c={c} />)}
      {arquivados.length > 0 && (
        <details className="group mt-4 border-t border-linha pt-2">
          <summary className="flex min-h-11 list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">Arquivados ({arquivados.length})<ChevronDown size={20} className="transition-transform group-open:rotate-180" /></summary>
          {arquivados.map((c) => (
            <button key={c.id} type="button" onClick={() => abrir({ tipo: 'cartao', id: c.id })} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-suave">
              <Selo icone="cartao" cor={c.cor} /><NomeEditavel>{c.name}</NomeEditavel>
            </button>
          ))}
        </details>
      )}
    </Cartao>
  )
}

function Parcelado({ p }) {
  const { visao, itens, abrir, salvar } = useApp()
  const { proxima: x, ultima } = p
  const c = visao.categoria(x.cat)
  const nome = x.desc || c.name
  const venceu = !x.card && x.date < hoje()
  return (
    <article className="grid gap-3 border-t border-linha py-5 first-of-type:border-0 first-of-type:pt-1 last:pb-0">
      <div className="flex items-center gap-3">
        <Selo icone={c.icone} cor={c.cor} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{nome}</h3>
          <p className="text-sm text-fraco">{x.of}x de {moeda(x.cents)}</p>
        </div>
        <Lapis nome={nome} onClick={() => abrir({ tipo: 'lancar', item: x })} />
      </div>
      <p className="text-2xl leading-none font-semibold tracking-tight">Faltam {moeda(p.falta)}</p>
      <Barra parte={p.pagas / p.itens.length} />
      <p className="text-sm text-fraco">
        <span className={venceu ? 'font-medium text-ruim' : ''}>Parcela {x.n} de {x.of} {x.card ? `na fatura ${visao.cartoes[x.card].name} de ${nomeMes(x.fatura)}` : `${venceu ? 'venceu' : 'vence'} em ${dataBR(x.date)}`}.</span>
        {ultima.n !== x.n && ` Termina em ${mesEAno(ultima.fatura || ultima.date)}.`}
      </p>
      {!x.card && <Botao onClick={() => salvar(alternarPaga(itens, x.id))}>Paguei {moeda(x.cents)}</Botao>}
    </article>
  )
}

function Parcelas() {
  const { visao, abrir } = useApp()
  const total = visao.parcelados.reduce((s, p) => s + p.falta, 0)
  return (
    <Cartao className="order-3 lg:order-none">
      <Titulo acao={<Adicionar onClick={() => abrir({ tipo: 'lancar', inicial: { type: 'out', repete: 'parcelado' } })} id="nova-parcela" />}>{total ? `Parcelas: ${moeda(total)}` : 'Parcelas'}</Titulo>
      {visao.parcelados.length === 0 && <Vazio titulo="Nenhuma parcela em aberto" texto="Compras parceladas aparecem aqui, com a próxima parcela pronta para marcar como paga." />}
      {visao.parcelados.map((p) => <Parcelado key={p.id} p={p} />)}
    </Cartao>
  )
}

function Divida({ d }) {
  const { visao, itens, mes, abrir, salvar } = useApp()
  const { pago, falta } = visao.situacao(d)
  const parcela = visao.parcelaDo(d, mes)
  const pagoAqui = visao.pagoNoMes(d.id, mes)
  const nm = nomeMes(mes)
  const atual = mes === mesAtual()
  const venceu = parcela > 0 && atual && d.day > 0 && d.day < diaDe(hoje())
  const fim = d.parc ? visao.previsao(d) : null
  const um = parcela > 0 && atual
  let situacao = ''
  if (parcela) situacao = `Parcela de ${moeda(parcela)}${d.day ? ` ${venceu ? 'venceu' : 'vence'} dia ${d.day}` : ` em ${nm}`}`
  else if (pagoAqui) situacao = d.parc ? `Parcela de ${nm} paga` : `${moeda(pagoAqui)} pagos em ${nm}`
  return (
    <article className="grid gap-3 border-t border-linha py-5 first-of-type:border-0 first-of-type:pt-1 last:pb-0">
      <div className="flex items-center gap-3">
        <Selo icone="divida" cor={visao.categoria('c-dividas').cor} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{d.name}</h3>
          <p className="text-sm text-fraco">Total de {moeda(d.total)}</p>
        </div>
        <Lapis nome={d.name} onClick={() => abrir({ tipo: 'divida', id: d.id })} />
      </div>
      <p className="text-2xl leading-none font-semibold tracking-tight">Faltam {moeda(falta)}</p>
      <Barra parte={pago / d.total} />
      {(situacao || fim) && (
        <p className="text-sm text-fraco">
          {situacao && <span className={venceu ? 'font-medium text-ruim' : ''}>{situacao}. </span>}
          {fim && (fim.vezes === 1 ? `Última parcela em ${mesEAno(fim.fim)}.` : `Faltam ${fim.vezes} parcelas, até ${mesEAno(fim.fim)}.`)}
        </p>
      )}
      {mes <= mesAtual() && (
        <div className="grid grid-cols-2 gap-2">
          {um && <Botao className="col-span-2" onClick={() => salvar(pagarDivida(itens, d, falta, { cents: parcela, data: hoje(), pay: visao.pagamentos(d.id)[0]?.pay || 'Pix' }))}>Paguei {moeda(parcela)}</Botao>}
          <Botao estilo="leve" className="px-2" onClick={() => abrir({ tipo: 'pagar', id: d.id })}>{um ? 'Outro valor' : 'Pagar parte'}</Botao>
          <Botao estilo="leve" className="px-2" onClick={() => abrir({ tipo: 'pagar', id: d.id, quitar: true })}>Quitar</Botao>
        </div>
      )}
    </article>
  )
}

function Dividas() {
  const { visao, abrir } = useApp()
  const abertas = visao.dividas.filter((d) => !visao.situacao(d).quitada).sort((a, b) => (a.day || 32) - (b.day || 32))
  const quitadas = visao.dividas.filter((d) => visao.situacao(d).quitada)
  const total = abertas.reduce((s, d) => s + visao.situacao(d).falta, 0)
  return (
    <Cartao className="order-4 lg:order-none">
      <Titulo acao={<Adicionar onClick={() => abrir({ tipo: 'divida' })} id="nova-divida" />}>{abertas.length ? `Dívidas: ${moeda(total)}` : 'Dívidas'}</Titulo>
      {abertas.length === 0 && <Vazio titulo={quitadas.length ? 'Nenhuma dívida em aberto' : 'Nenhuma dívida cadastrada'} texto="Cadastre o valor total e vá registrando o que pagar. Cada pagamento entra sozinho nos gastos do mês." />}
      {abertas.map((d) => <Divida key={d.id} d={d} />)}
      {quitadas.length > 0 && (
        <details className="group mt-4 border-t border-linha pt-2">
          <summary className="flex min-h-11 list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">Quitadas ({quitadas.length})<ChevronDown size={20} className="transition-transform group-open:rotate-180" /></summary>
          {quitadas.map((d) => {
            const { pago, falta } = visao.situacao(d)
            const ultimo = visao.pagamentos(d.id)[0]
            return (
              <button key={d.id} type="button" onClick={() => abrir({ tipo: 'divida', id: d.id })} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-suave">
                <Selo icone="divida" cor="verde" />
                <span className="min-w-0"><NomeEditavel>{d.name}</NomeEditavel><span className="block text-sm text-fraco">{moeda(pago)} pagos{ultimo && `, quitada em ${dataBR(ultimo.date)}`}{falta > 0 && `, ${moeda(falta)} de desconto`}</span></span>
              </button>
            )
          })}
        </details>
      )}
    </Cartao>
  )
}

export default function Contas() {
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
      {/* no celular as duas colunas viram uma só, na ordem dos números order-* */}
      <div className="contents lg:grid lg:grid-cols-1 lg:gap-5">
        <Mensais />
        <Parcelas />
      </div>
      <div className="contents lg:grid lg:grid-cols-1 lg:gap-5">
        <Cartoes />
        <Dividas />
      </div>
    </div>
  )
}
