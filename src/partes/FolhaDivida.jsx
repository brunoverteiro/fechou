import { useState } from 'react'
import { pagarDivida, primeiroMes, salvarDivida } from '../lib/acoes'
import { dataBR, dataNoMes, hoje, mesAtual, moeda } from '../lib/dinheiro'
import { useApp } from './contexto'
import { PAGAMENTOS } from './FolhaLancar'
import { Botao, Campo, CampoValor, Escolha, Folha } from './ui'

export function FolhaDivida({ id, aoFechar }) {
  const { visao, itens, salvar, abrir } = useApp()
  const divida = visao.dividas.find((d) => d.id === id)
  const [f, setF] = useState(() => ({ name: divida?.name || '', total: divida?.total || 0, paid0: divida?.paid0 || 0, parc: divida?.parc || 0, day: divida?.day ? String(divida.day) : '' }))
  const [erro, setErro] = useState('')
  const muda = (m) => { setF((a) => ({ ...a, ...m })); setErro('') }
  const pagamentos = divida ? visao.pagamentos(id) : []
  const falta = f.total - f.paid0 - pagamentos.reduce((s, x) => s + x.cents, 0)
  const dia = Math.min(31, Math.max(0, Math.round(Number(f.day)) || 0))
  const vezes = f.parc ? Math.ceil(falta / f.parc) : 0

  let dica = 'O que você já pagou antes só abate da dívida. Não entra nos gastos dos meses.'
  if (divida?.closed) dica = 'Dívida finalizada com desconto.'
  else if (f.total && falta > 0 && vezes) dica = `Faltam ${moeda(falta)}, em ${vezes} ${vezes === 1 ? 'parcela' : 'parcelas'}.${!divida && dia ? ` A primeira vence em ${dataBR(dataNoMes(primeiroMes(dia), dia))}.` : ''}`
  else if (divida && falta > 0) dica = `Faltam ${moeda(falta)}. Se entrarem juros, aumente o valor total.`

  function gravar(e) {
    e.preventDefault()
    if (!f.name.trim()) return setErro('Dê um nome para a dívida.')
    if (!f.total) return setErro('Digite o valor total.')
    if (!divida && f.paid0 >= f.total) return setErro('O que já foi pago precisa ser menor que o total.')
    aoFechar()
    salvar(salvarDivida(itens, id, { name: f.name.trim(), total: f.total, paid0: f.paid0, parc: f.parc, day: dia }))
  }

  return (
    <Folha titulo={divida ? 'Editar dívida' : 'Nova dívida'} aoFechar={aoFechar}>
      <form className="grid gap-5" noValidate onSubmit={gravar}>
        <Campo rotulo="Nome da dívida" value={f.name} onChange={(e) => muda({ name: e.target.value })} maxLength={60} autoComplete="off" placeholder="Ex.: empréstimo, cartão, loja" autoFocus={!divida} id="divida-nome" />
        <div className="grid grid-cols-2 gap-3">
          <CampoValor rotulo="Valor total" valor={f.total} aoMudar={(total) => muda({ total })} id="divida-total" />
          <CampoValor rotulo="Já paguei antes" valor={f.paid0} aoMudar={(paid0) => muda({ paid0 })} placeholder="Opcional" id="divida-paga" />
          <CampoValor rotulo="Parcela por mês" valor={f.parc} aoMudar={(parc) => muda({ parc })} placeholder="Opcional" id="divida-parcela" />
          <Campo rotulo="Dia do vencimento" type="number" inputMode="numeric" min="1" max="31" value={f.day} onChange={(e) => muda({ day: e.target.value })} placeholder="Opcional" id="divida-dia" />
        </div>
        <p className="text-sm text-fraco" role="status">{dica}</p>
        {erro && <p role="alert" className="font-medium text-ruim">{erro}</p>}
        <div className="grid gap-2">
          <Botao type="submit" className="min-h-14 text-lg">Salvar</Botao>
          {divida?.closed && <Botao estilo="borda" onClick={() => { aoFechar(); salvar({ ch: { [id]: { ...itens[id], closed: false } }, msg: 'Dívida reaberta' }) }}>Reabrir dívida</Botao>}
          {divida && <Botao estilo="perigo" onClick={() => { aoFechar(); salvar({ ch: { [id]: null }, msg: 'Dívida apagada. Os pagamentos continuam nos meses' }) }}>Apagar dívida</Botao>}
        </div>
        {pagamentos.length > 0 && (
          <div>
            <h3 className="mb-1 font-semibold">Pagamentos</h3>
            {pagamentos.map((x) => (
              <button key={x.id} type="button" onClick={() => abrir({ tipo: 'lancar', item: x })} className="flex min-h-12 w-full items-center justify-between border-t border-linha text-left hover:bg-suave">
                <span>{dataBR(x.date)} <span className="text-fraco">{x.pay}</span></span><b className="font-semibold">{moeda(x.cents)}</b>
              </button>
            ))}
          </div>
        )}
      </form>
    </Folha>
  )
}

export function FolhaPagar({ id, quitar: jaQuita, aoFechar }) {
  const { visao, itens, mes, salvar } = useApp()
  const divida = visao.dividas.find((d) => d.id === id)
  const { falta } = visao.situacao(divida)
  const parcela = visao.parcelaDo(divida, mes) || (divida.parc ? Math.min(divida.parc, falta) : 0)
  const [cents, setCents] = useState(jaQuita ? falta : 0)
  const [data, setData] = useState(mes === mesAtual() ? hoje() : dataNoMes(mes, divida.day || 1))
  const [pay, setPay] = useState(visao.pagamentos(id)[0]?.pay || 'Pix')
  const [quitar, setQuitar] = useState(!!jaQuita)
  const [erro, setErro] = useState('')
  const fecha = cents >= falta || (quitar && cents > 0)

  let dica = `Faltam ${moeda(falta)}. Quando chegar a zero, a dívida é finalizada sozinha.`
  if (cents > falta) dica = `São ${moeda(cents - falta)} a mais do que falta. A dívida fica quitada.`
  else if (cents === falta) dica = 'Com este pagamento a dívida fica quitada.'
  else if (cents && quitar) dica = `A dívida fica quitada, com ${moeda(falta - cents)} de desconto.`
  else if (cents) dica = `Depois deste pagamento vão faltar ${moeda(falta - cents)}.`

  function gravar(e) {
    e.preventDefault()
    if (!cents) return setErro('Digite quanto você pagou.')
    if (!data) return setErro('Escolha a data.')
    aoFechar()
    salvar(pagarDivida(itens, divida, falta, { cents, data, pay, quitar }))
  }
  return (
    <Folha titulo={`${jaQuita ? 'Quitar' : 'Pagar'} ${divida.name}`} aoFechar={aoFechar}>
      <form className="grid gap-5" noValidate onSubmit={gravar}>
        <div className="grid gap-2">
          <CampoValor rotulo="Quanto você pagou" grande valor={cents} aoMudar={(v) => { setCents(v); setErro('') }} autoFocus={!jaQuita} id="pagar-valor" />
          <div className="flex flex-wrap gap-2">
            {parcela > 0 && parcela < falta && <Botao estilo="leve" className="px-4" onClick={() => setCents(parcela)}>Parcela: {moeda(parcela)}</Botao>}
            <Botao estilo="leve" className="px-4" onClick={() => setCents(falta)}>Tudo: {moeda(falta)}</Botao>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} id="pagar-data" />
          <Escolha rotulo="Pagamento" opcoes={PAGAMENTOS} value={pay} onChange={(e) => setPay(e.target.value)} />
        </div>
        <label className="flex min-h-12 items-center gap-3 font-medium">
          <input type="checkbox" checked={quitar} onChange={(e) => setQuitar(e.target.checked)} className="size-6 accent-marca" id="pagar-quitar" /> Finalizar a dívida com este valor
        </label>
        <p className="text-sm text-fraco" role="status">{dica}</p>
        {erro && <p role="alert" className="font-medium text-ruim">{erro}</p>}
        <Botao type="submit" className="min-h-14 text-lg">{fecha ? 'Quitar dívida' : 'Salvar pagamento'}</Botao>
      </form>
    </Folha>
  )
}
