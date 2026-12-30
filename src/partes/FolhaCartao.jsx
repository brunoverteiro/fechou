import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { apagarCartao, marcarFatura, salvarCartao } from '../lib/acoes'
import { faturaDe, venceEm } from '../lib/cartoes'
import { dataBR, hoje, maiuscula, moeda, nomeMes, somaMes } from '../lib/dinheiro'
import { useApp } from './contexto'
import Linha from './Linha'
import { Botao, Campo, CampoValor, EscolhaCor, Folha, Selo } from './ui'

const CORES_NOVAS = ['violeta', 'laranja', 'azul', 'verde', 'vermelho', 'petroleo']

// voltar: folha que estava aberta quando a pessoa resolveu cadastrar o cartão
export function FolhaCartao({ id, voltar, aoFechar }) {
  const { visao, itens, salvar, abrir } = useApp()
  const cartao = visao.cartoes[id]
  const [f, setF] = useState(() => {
    const usadas = Object.values(visao.cartoes).map((c) => c.cor)
    return { name: cartao?.name || '', fecha: cartao ? String(cartao.fecha) : '', vence: cartao ? String(cartao.vence) : '', limit: cartao?.limit || 0, cor: cartao?.cor || CORES_NOVAS.find((c) => !usadas.includes(c)) || 'cinza' }
  })
  const [erro, setErro] = useState('')
  const muda = (m) => { setF((a) => ({ ...a, ...m })); setErro('') }
  const fecha = Number(f.fecha)
  const vence = Number(f.vence)
  const diaBom = (n) => Number.isInteger(n) && n >= 1 && n <= 31
  const completo = diaBom(fecha) && diaBom(vence) && fecha !== vence
  const sair = () => (voltar ? abrir(voltar) : aoFechar())

  function gravar(e) {
    e.preventDefault()
    if (!f.name.trim()) return setErro('Dê um nome para o cartão.')
    if (!diaBom(fecha)) return setErro('Digite o dia em que a fatura fecha, de 1 a 31.')
    if (!diaBom(vence)) return setErro('Digite o dia em que a fatura vence, de 1 a 31.')
    if (fecha === vence) return setErro('O dia de fechar e o de vencer precisam ser diferentes.')
    const acao = salvarCartao(itens, id, { name: f.name.trim(), fecha, vence, limit: f.limit, cor: f.cor })
    salvar(acao)
    if (voltar) abrir({ ...voltar, rascunho: { ...voltar.rascunho, card: Object.keys(acao.ch)[0], fat: '' } })
    else aoFechar()
  }
  return (
    <Folha titulo={cartao ? 'Editar cartão' : 'Novo cartão'} aoFechar={sair}>
      <form className="grid gap-5" noValidate onSubmit={gravar}>
        <div className="flex items-end gap-3">
          <Selo icone="cartao" cor={f.cor} tamanho={48} />
          <div className="flex-1"><Campo rotulo="Nome do cartão" value={f.name} onChange={(e) => muda({ name: e.target.value })} maxLength={30} autoComplete="off" placeholder="Ex.: nome do banco" autoFocus={!cartao} id="cartao-nome" /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Fecha no dia" type="number" inputMode="numeric" min="1" max="31" value={f.fecha} onChange={(e) => muda({ fecha: e.target.value })} id="cartao-fecha" />
          <Campo rotulo="Vence no dia" type="number" inputMode="numeric" min="1" max="31" value={f.vence} onChange={(e) => muda({ vence: e.target.value })} id="cartao-vence" />
        </div>
        <p className="-mt-2 text-sm text-fraco" role="status">{completo ? `Uma compra feita hoje entra na fatura que vence em ${dataBR(venceEm({ fecha, vence }, faturaDe({ fecha, vence }, hoje())))}.` : 'Os dois dias aparecem na fatura ou no app do banco.'}</p>
        <CampoValor rotulo="Limite (opcional)" valor={f.limit} aoMudar={(limit) => muda({ limit })} placeholder="Sem limite" id="cartao-limite" />
        <EscolhaCor valor={f.cor} aoMudar={(cor) => muda({ cor })} />
        {erro && <p role="alert" className="font-medium text-ruim">{erro}</p>}
        <div className="grid gap-2">
          <Botao type="submit" className="min-h-14 text-lg">{cartao?.off ? 'Salvar e reativar' : 'Salvar'}</Botao>
          {cartao && !cartao.off && <Botao estilo="perigo" onClick={() => { aoFechar(); salvar(apagarCartao(itens, id)) }}>Remover cartão</Botao>}
        </div>
        {cartao && !cartao.off && <p className="text-sm text-fraco">Ao mudar os dias, as compras ainda não pagas vão para a fatura certa. Ao remover, o que já foi lançado continua.</p>}
      </form>
    </Folha>
  )
}

export function situacaoFatura(f) {
  if (!f.itens.length) return `Sem compras. Fecha em ${dataBR(f.fecha)}.`
  if (!f.falta) return 'Fatura paga.'
  if (f.date < hoje()) return `Venceu em ${dataBR(f.date)}.`
  if (f.fecha <= hoje()) return `Já fechou e vence em ${dataBR(f.date)}.`
  return `Fecha em ${dataBR(f.fecha)} e vence em ${dataBR(f.date)}.`
}

export function FolhaFatura({ id, mes, aoFechar }) {
  const { visao, itens, salvar, abrir } = useApp()
  const [m, setM] = useState(mes)
  const f = visao.fatura(id, m)
  const venceu = f.falta > 0 && f.date < hoje()
  const marcar = (paga) => { aoFechar(); salvar(marcarFatura(itens, f, paga)) }
  return (
    <Folha titulo={f.desc} aoFechar={aoFechar}>
      <div className="-mt-2 flex items-center gap-1">
        <button type="button" onClick={() => setM(somaMes(m, -1))} aria-label="Fatura anterior" className="-ml-2.5 grid size-11 place-items-center rounded-full hover:bg-suave"><ChevronLeft size={22} /></button>
        <p className="font-medium" aria-live="polite" id="fatura-mes">{maiuscula(nomeMes(m))} {m.slice(0, 4)}</p>
        <button type="button" onClick={() => setM(somaMes(m, 1))} aria-label="Próxima fatura" className="grid size-11 place-items-center rounded-full hover:bg-suave"><ChevronRight size={22} /></button>
      </div>
      <div>
        <p className="text-4xl font-semibold tracking-tight">{moeda(f.total)}</p>
        <p className={`mt-1 ${venceu ? 'font-medium text-ruim' : 'text-fraco'}`}>{situacaoFatura(f)}{f.falta > 0 && f.falta < f.total && ` Faltam ${moeda(f.falta)}.`}</p>
      </div>
      <div className="grid gap-2">
        {f.falta > 0 && <Botao className="min-h-14 text-lg" onClick={() => marcar(true)}>Paguei {moeda(f.falta)}</Botao>}
        {f.itens.length > 0 && !f.falta && <Botao estilo="borda" onClick={() => marcar(false)}>Desmarcar pagamento</Botao>}
        {!f.cartao.off && <Botao estilo="leve" onClick={() => abrir({ tipo: 'lancar', inicial: { type: 'out', pay: 'Crédito', card: id } })}><Plus size={18} />Lançar compra</Botao>}
      </div>
      {f.itens.length > 0 && (
        <div>
          <h3 className="mb-1 font-semibold">{f.itens.length} {f.itens.length === 1 ? 'compra' : 'compras'}</h3>
          {f.itens.map((x) => <Linha key={x.id + (x.occ || '')} item={x} naFatura />)}
        </div>
      )}
    </Folha>
  )
}
