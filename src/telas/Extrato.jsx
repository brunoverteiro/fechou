import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { soma } from '../lib/contas'
import { moeda, nomeDia, nomeMes } from '../lib/dinheiro'
import { useApp } from '../partes/contexto'
import Linha from '../partes/Linha'
import { Abas, Botao, Cartao, Vazio } from '../partes/ui'

export default function Extrato() {
  const { visao, mes, filtroCat, verCategoria, abrir } = useApp()
  const [tipo, setTipo] = useState('tudo')
  const [busca, setBusca] = useState('')
  const todos = visao.doMes(mes)
  const q = busca.trim().toLowerCase()
  const lista = todos.filter((x) => (tipo === 'tudo' || x.type === tipo) && (!filtroCat || x.cat === filtroCat) && (!q || `${x.desc} ${visao.categoria(x.cat).name} ${x.pay}`.toLowerCase().includes(q)))
  const dias = {}
  for (const x of lista) (dias[x.date] ??= []).push(x)
  const filtrado = filtroCat || q || tipo !== 'tudo'

  return (
    <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-cartao p-1 [&>div]:bg-transparent [&>div]:p-0"><Abas nome="Mostrar" opcoes={[['tudo', 'Tudo'], ['out', 'Gastos'], ['in', 'Receitas']]} valor={tipo} aoMudar={setTipo} /></div>
        <label className="flex min-h-13 items-center gap-2 rounded-2xl bg-cartao px-4 focus-within:outline-3 focus-within:outline-marca/60">
          <Search size={20} className="shrink-0 text-fraco" aria-hidden="true" />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={`Buscar em ${nomeMes(mes)}`} aria-label="Buscar neste mês" className="h-12 w-full bg-transparent text-base outline-none" id="busca" />
        </label>
      </div>
      {filtroCat && <button type="button" onClick={() => verCategoria('')} className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-full bg-marca px-4 font-medium text-sobre-marca">{visao.categoria(filtroCat).name}<X size={18} aria-label="Tirar filtro" /></button>}
      <Cartao>
        {lista.length === 0 ? (
          todos.length ? <Vazio titulo="Nada encontrado" texto="Mude a busca ou o filtro." /> : (
            <Vazio titulo={`Nada lançado em ${nomeMes(mes)}`} texto="Registre um gasto ou uma receita deste mês."><Botao onClick={() => abrir({ tipo: 'lancar' })}>Lançar</Botao></Vazio>
          )
        ) : (
          <>
            {filtrado && <p className="mb-3 text-fraco">{lista.length} {lista.length === 1 ? 'lançamento' : 'lançamentos'}{soma(lista, 'out') > 0 && `, ${moeda(soma(lista, 'out'))} em gastos`}{soma(lista, 'in') > 0 && `, ${moeda(soma(lista, 'in'))} em receitas`}</p>}
            {Object.entries(dias).map(([data, xs], i) => (
              <section key={data} className={i ? 'mt-5' : ''}>
                <h2 className="mb-1 flex justify-between gap-3 text-sm font-medium text-fraco"><span>{nomeDia(data)}</span>{xs.length > 1 && soma(xs, 'out') > 0 && <span>{moeda(soma(xs, 'out'))}</span>}</h2>
                {xs.map((x) => <Linha key={x.id} item={x} />)}
              </section>
            ))}
          </>
        )}
      </Cartao>
    </div>
  )
}
