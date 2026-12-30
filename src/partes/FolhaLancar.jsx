import { useState } from 'react'
import { apagarFixa, apagarLancamento, criarLancamento, editarFixa, editarLancamento, editarParcelas, parcelas } from '../lib/acoes'
import { faturaDe, venceEm } from '../lib/cartoes'
import { pagavel } from '../lib/contas'
import { dataBR, diaDe, hoje, maiuscula, mesAtual, moeda, nomeMes, somaMes } from '../lib/dinheiro'
import { useApp } from './contexto'
import { Abas, Atalho, Botao, Campo, CampoValor, Escolha, Folha, Selo } from './ui'

export const PAGAMENTOS = ['Pix', 'Crédito', 'Débito', 'Dinheiro', 'Boleto']

export default function FolhaLancar({ item, inicial = {}, mesDaConta, rascunho, aoFechar }) {
  const { visao, itens, mes: mesAberto, setMes, salvar, abrir } = useApp()
  const mes = mesDaConta || mesAberto
  const fixa = item?.kind === 'fix'
  const temProximas = item?.of && item.n < item.of // parcela com outras depois dela
  const podeMarcar = item && pagavel(item)
  const deDivida = !!item?.debt // pagamento de dívida: tipo e categoria não mudam
  const ativos = Object.values(visao.cartoes).filter((c) => !c.off || c.id === item?.card)
  // cartão sugerido: o da última compra
  const cartaoPadrao = () => {
    const ultima = Object.values(itens).filter((x) => x.card && ativos.some((c) => c.id === x.card)).sort((a, b) => (b.at || 0) - (a.at || 0))[0]
    return ultima?.card || ativos[0]?.id || ''
  }
  const [f, setF] = useState(() => rascunho || ({
    type: item?.type || inicial.type || 'out', cents: item?.cents || 0, cat: item?.cat || '', desc: item?.desc || '', pay: item?.pay || inicial.pay || 'Pix',
    card: item ? item.card || '' : inicial.card || cartaoPadrao(), fat: (item?.kind === 'tx' && item.fatura) || '', // fat vazia = escolhida pela data
    data: item?.date || (mes === mesAtual() ? hoje() : `${mes}-01`), repete: inicial.repete || 'uma', vezes: '2', pg: !!item?.pg,
  }))
  const [erro, setErro] = useState('')
  const muda = (m) => { setF((a) => ({ ...a, ...m })); setErro('') }
  const cats = Object.values(visao.cats).filter((c) => c.type === f.type && (!c.off || c.id === f.cat))
  const nm = nomeMes(mes)
  const n = parcelas(f.vezes)
  const noCredito = f.type === 'out' && f.pay === 'Crédito' && !deDivida
  const cartao = noCredito ? visao.cartoes[f.card] : undefined
  const automatica = cartao && f.data ? faturaDe(cartao, f.data) : ''
  const fat = cartao ? f.fat || automatica : ''
  const mensal = fixa || f.repete === 'mensal'
  const faturas = automatica ? [...new Set([somaMes(automatica, -1), automatica, somaMes(automatica, 1), fat])].sort() : []

  async function fazer(acao, novoMes = mesAberto) {
    aoFechar()
    setMes(novoMes)
    await salvar(acao)
  }
  function gravar(soEste) {
    if (!f.cents) return setErro('Digite o valor.')
    if (!f.cat) return setErro('Escolha uma categoria.')
    if (!f.data) return setErro('Escolha a data.')
    const { pg, card, ...resto } = f
    const campos = { ...resto, desc: f.desc.trim(), cartao, fat, ...(podeMarcar && !cartao ? { pg } : {}) }
    if (!item) return fazer(criarLancamento(campos), f.data.slice(0, 7))
    if (fixa) return fazer(editarFixa(itens, item, campos, mes, soEste))
    if (temProximas && !soEste) return fazer(editarParcelas(itens, item, campos))
    // mudou a data de mês: acompanha o lançamento
    fazer(editarLancamento(itens, item, campos), f.data === item.date ? mesAberto : f.data.slice(0, 7))
  }

  return (
    <Folha titulo={!item ? 'Lançar' : fixa ? 'Editar conta mensal' : item.of ? `Editar parcela ${item.n} de ${item.of}` : deDivida ? 'Editar pagamento' : item.type === 'in' ? 'Editar receita' : 'Editar gasto'} aoFechar={aoFechar}>
      <form className="grid gap-5" noValidate onSubmit={(e) => { e.preventDefault(); gravar(false) }}>
        {!deDivida && <Abas nome="Tipo" opcoes={[['out', 'Gasto'], ['in', 'Receita']]} valor={f.type} aoMudar={(type) => muda({ type, cat: '' })} />}
        <CampoValor rotulo={f.repete === 'parcelado' ? 'Valor total da compra' : 'Valor em reais'} grande valor={f.cents} aoMudar={(cents) => muda({ cents })} autoFocus={!item} id="valor" />
        {!deDivida && <fieldset>
          <legend className="mb-2 text-[15px] font-medium">Categoria</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {cats.map((c) => (
              <button key={c.id} type="button" aria-pressed={f.cat === c.id} onClick={() => muda({ cat: c.id })} className={`flex min-h-24 flex-col items-center gap-1.5 rounded-2xl border-2 px-1 pt-2.5 pb-2 text-center text-[13px] leading-tight font-medium ${f.cat === c.id ? 'border-marca bg-suave' : 'border-transparent hover:bg-suave'}`}>
                <Selo icone={c.icone} cor={c.cor} />
                <span className="max-w-full break-words">{c.name}</span>
              </button>
            ))}
          </div>
        </fieldset>}
        <Campo rotulo="Descrição (opcional)" value={f.desc} onChange={(e) => muda({ desc: e.target.value })} maxLength={80} autoComplete="off" placeholder="Ex.: compra da semana" id="descricao" />
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data" type="date" value={f.data} onChange={(e) => muda({ data: e.target.value, fat: '' })} id="data" />
          <Escolha rotulo="Pagamento" opcoes={PAGAMENTOS.includes(f.pay) ? PAGAMENTOS : [f.pay, ...PAGAMENTOS]} value={f.pay} onChange={(e) => muda({ pay: e.target.value, ...(e.target.value === 'Crédito' && !f.card ? { card: cartaoPadrao(), fat: '' } : {}) })} id="pagamento" />
        </div>
        {noCredito && (ativos.length ? (
          <div className="grid gap-2">
            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
              <Escolha rotulo="Cartão" opcoes={[...ativos.map((c) => [c.id, c.name]), ['', 'Sem cartão']]} value={f.card} onChange={(e) => muda({ card: e.target.value, fat: '' })} id="cartao" />
              {cartao && fat && !mensal && <Escolha rotulo={f.repete === 'parcelado' ? 'Primeira fatura' : 'Fatura'} opcoes={faturas.map((m) => [m, `${maiuscula(nomeMes(m))}, dia ${diaDe(venceEm(cartao, m))}`])} value={fat} onChange={(e) => muda({ fat: e.target.value })} id="fatura" />}
            </div>
            <p className="text-sm text-fraco" role="status">
              {!cartao ? 'Conta como gasto na data da compra, fora de qualquer fatura.'
                : !fat ? 'Escolha a data para saber a fatura.'
                : mensal ? `Entra todo mês na fatura. A de ${nomeMes(f.data)} vence em ${dataBR(venceEm(cartao, fat))}.`
                : venceEm(cartao, fat) < hoje() && !item ? 'Essa fatura já venceu, então a compra entra como paga.'
                : `Vence em ${dataBR(venceEm(cartao, fat))} e conta nos gastos de ${nomeMes(fat)}.`}
            </p>
          </div>
        ) : (
          <p className="text-sm text-fraco">Cadastre o cartão para esta compra entrar na fatura. <Atalho className="my-0! ml-1" onClick={() => abrir({ tipo: 'cartao', voltar: { tipo: 'lancar', item, inicial, mesDaConta, rascunho: f } })}>Cadastrar cartão</Atalho></p>
        ))}
        {!item && (
          <div className="grid gap-3">
            <Abas nome="Repetição" opcoes={[['uma', 'Uma vez'], ['parcelado', 'Parcelado'], ['mensal', 'Todo mês']]} valor={f.repete} aoMudar={(repete) => muda({ repete })} />
            {f.repete === 'parcelado' && <Campo rotulo="Número de parcelas" type="number" inputMode="numeric" min="2" max="72" value={f.vezes} onChange={(e) => muda({ vezes: e.target.value })} id="vezes" />}
            {f.repete === 'parcelado' && <p className="text-sm text-fraco">{f.cents ? `${n} parcelas de ${moeda(Math.floor(f.cents / n))}, uma por mês a partir da data.` : 'Digite o valor total e o site divide.'}</p>}
            {f.repete === 'mensal' && f.data && <p className="text-sm text-fraco">Entra sozinho em todos os meses, no dia {diaDe(f.data)}.</p>}
          </div>
        )}
        {podeMarcar && !cartao && (
          <label className="flex min-h-12 items-center gap-3 font-medium">
            <input type="checkbox" checked={f.pg} onChange={(e) => muda({ pg: e.target.checked })} className="size-6 accent-marca" id="ja-paguei" /> {item.of ? 'Já paguei esta parcela' : 'Já paguei'}
          </label>
        )}
        {erro && <p role="alert" className="font-medium text-ruim">{erro}</p>}
        <div className="grid gap-2">
          <Botao type="submit" className="min-h-14 text-lg">{fixa ? `Salvar de ${nm} em diante` : temProximas ? 'Salvar nesta e nas próximas' : 'Salvar'}</Botao>
          {temProximas && <Botao estilo="borda" onClick={() => gravar(true)}>Salvar só nesta</Botao>}
          {fixa && <Botao estilo="borda" onClick={() => gravar(true)}>Salvar só em {nm}</Botao>}
          {fixa && <Botao estilo="perigo" onClick={() => fazer(apagarFixa(itens, item, mes, false))}>Finalizar a partir de {nm}</Botao>}
          {fixa && <Botao estilo="perigo" onClick={() => fazer(apagarFixa(itens, item, mes, true))}>Apagar só em {nm}</Botao>}
          {item && !fixa && <Botao estilo="perigo" onClick={() => fazer(apagarLancamento(itens, item, false))}>{item.of ? 'Apagar só esta parcela' : 'Apagar'}</Botao>}
          {item?.of && item.n < item.of && <Botao estilo="perigo" onClick={() => fazer(apagarLancamento(itens, item, true))}>Apagar esta e as próximas</Botao>}
        </div>
      </form>
    </Folha>
  )
}
