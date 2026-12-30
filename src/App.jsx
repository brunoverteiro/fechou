import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, House, Moon, Plus, ReceiptText, Settings, Sun, WalletCards } from 'lucide-react'
import { supabase } from './lib/supabase'
import { chaveCopia, useDados, useSessao, useTela, useTema } from './lib/ganchos'
import { montarVisao } from './lib/contas'
import { hoje, maiuscula, mesAtual, nomeMes, somaMes } from './lib/dinheiro'
import { Contexto } from './partes/contexto'
import { Logo } from './partes/Marca'
import FolhaLancar from './partes/FolhaLancar'
import FolhaCategoria from './partes/FolhaCategoria'
import { FolhaDivida, FolhaPagar } from './partes/FolhaDivida'
import { FolhaCartao, FolhaFatura } from './partes/FolhaCartao'
import Login from './telas/Login'
import Inicio from './telas/Inicio'
import Extrato from './telas/Extrato'
import Contas from './telas/Contas'
import Ajustes from './telas/Ajustes'

const MENU = [['inicio', 'Início', House], ['extrato', 'Extrato', ReceiptText], ['contas', 'Contas', WalletCards], ['ajustes', 'Ajustes', Settings]]
const TELAS = { inicio: Inicio, extrato: Extrato, contas: Contas, ajustes: Ajustes }

export default function App() {
  const sessao = useSessao()
  const tema = useTema()
  const [demo, setDemo] = useState(false)
  if (demo) return <Painel key="demo" demo tema={tema} aoSairDaDemo={() => setDemo(false)} />
  if (sessao.fase === 'carregando') return <p className="grid min-h-dvh place-content-center text-fraco">Abrindo…</p>
  if (sessao.fase !== 'dentro') return <Login novaSenha={sessao.fase === 'nova-senha'} aoVerExemplo={() => setDemo(true)} />
  return <Painel key={sessao.usuario.id} usuario={sessao.usuario} tema={tema} verExemplo={() => setDemo(true)} />
}

function Painel({ usuario, demo = false, tema, aoSairDaDemo, verExemplo }) {
  const { itens, gravar, ler, semConexao } = useDados(demo ? null : usuario.id)
  const [dia, setDia] = useState(hoje)
  const visao = useMemo(() => montarVisao(itens || {}), [itens, dia]) // o dia muda o que está vencido e o mês atual
  const [tela, irPara] = useTela()
  const [mes, setMes] = useState(mesAtual)
  const [folha, setFolha] = useState(null)
  const [filtroCat, setFiltroCat] = useState('')
  const [aviso, setAviso] = useState(null)
  const relogio = useRef(0)
  const jaUsado = useRef(null)
  const salvoEm = useRef(0)
  const toque = useRef({ x: 0, y: 0 })

  // app aberto na virada do dia: atualiza as datas e acompanha a troca de mês
  useEffect(() => {
    const conferir = () => {
      if (document.hidden || hoje() === dia) return
      setMes((m) => (m === dia.slice(0, 7) ? mesAtual() : m))
      setDia(hoje())
    }
    const t = setInterval(conferir, 60000)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [dia])

  const avisar = useCallback((texto, desfazer) => {
    clearTimeout(relogio.current)
    setAviso({ texto, desfazer })
    relogio.current = setTimeout(() => setAviso(null), desfazer ? 7000 : 4000)
  }, [])

  const salvar = useCallback(async ({ ch, msg }) => {
    if (jaUsado.current === itens) return // toque duplo: a tela ainda não mudou desde a última gravação
    jaUsado.current = itens
    salvoEm.current = performance.now()
    try {
      const antes = await gravar(ch)
      avisar(msg, async () => {
        try { await gravar(antes); avisar('Desfeito') } catch { avisar('Não deu para desfazer. Confira a internet.') }
      })
    } catch {
      avisar('Não salvou. Confira a internet e tente de novo.')
    }
  }, [gravar, avisar, itens])

  // Toque duplo em Paguei: a lista sobe e o segundo toque cairia na conta de baixo. Ignora o que vem no mesmo ponto logo depois de salvar.
  const conferirToque = (e) => {
    if (!e.detail) return // teclado
    const { x, y } = toque.current
    if (e.timeStamp - salvoEm.current < 400 && Math.hypot(e.clientX - x, e.clientY - y) < 24) {
      e.preventDefault()
      e.stopPropagation()
    } else toque.current = { x: e.clientX, y: e.clientY }
  }

  const ir = (t) => { setFiltroCat(''); irPara(t) }
  const verCategoria = (id) => { setFiltroCat(id); if (id) irPara('extrato') }
  const fechar = () => setFolha(null)

  async function sair() {
    if (demo) return aoSairDaDemo()
    try { localStorage.removeItem(chaveCopia(usuario.id)) } catch { /* nada a apagar */ }
    await supabase.auth.signOut({ scope: 'local' })
  }

  const Tela = TELAS[tela]
  const pronto = itens !== null
  const comMes = tela !== 'ajustes'
  const IconeTema = tema.escuro ? Sun : Moon

  return (
    <Contexto.Provider value={{ visao, itens: itens || {}, mes, setMes, ir, abrir: setFolha, salvar, avisar, filtroCat, verCategoria, usuario, demo, sair, tema, verExemplo }}>
      <div className="contents" onClickCapture={conferirToque}>
      <div className="mx-auto max-w-[1240px] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col gap-1 px-4 py-6 lg:flex">
          <div className="mb-6 px-1"><Logo /></div>
          {MENU.map(([t, nome, I]) => (
            <button key={t} type="button" onClick={() => ir(t)} aria-current={tela === t ? 'page' : undefined} className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 text-left font-medium ${tela === t ? 'bg-cartao text-marca-texto' : 'text-fraco hover:text-texto'}`}><I size={21} aria-hidden="true" />{nome}</button>
          ))}
          <button type="button" disabled={!pronto} onClick={() => setFolha({ tipo: 'lancar' })} className="mt-4 flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-marca font-semibold text-sobre-marca hover:brightness-110"><Plus size={21} aria-hidden="true" />Lançar</button>
        </aside>

        <div className="px-4 pt-[env(safe-area-inset-top)] pb-32 lg:px-6 lg:pb-12">
          <header className="flex min-h-18 items-center gap-1 lg:min-h-22">
            {comMes ? (
              <>
                <button type="button" onClick={() => setMes(somaMes(mes, -1))} aria-label="Mês anterior" className="-ml-2.5 grid size-11 place-items-center rounded-full hover:bg-cartao"><ChevronLeft size={24} /></button>
                <h1 aria-live="polite" className="text-xl font-semibold tracking-tight whitespace-nowrap lg:min-w-52 lg:text-center lg:text-2xl">{maiuscula(nomeMes(mes))} {mes.slice(0, 4)}</h1>
                <button type="button" onClick={() => setMes(somaMes(mes, 1))} aria-label="Próximo mês" className="grid size-11 place-items-center rounded-full hover:bg-cartao"><ChevronRight size={24} /></button>
                {mes !== mesAtual() && <button type="button" onClick={() => setMes(mesAtual())} className="ml-1 min-h-11 px-1 font-medium text-marca-texto hover:underline">Hoje</button>}
              </>
            ) : <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>}
            <button type="button" onClick={() => tema.setTema(tema.escuro ? 'claro' : 'escuro')} aria-label={tema.escuro ? 'Usar tema claro' : 'Usar tema escuro'} className="ml-auto grid size-11 place-items-center rounded-full bg-cartao hover:text-marca-texto"><IconeTema size={21} /></button>
          </header>

          {(demo || semConexao) && (
            <p className="mb-4 flex min-h-13 items-center justify-between gap-3 rounded-2xl bg-texto px-4 py-1 text-fundo" role="status">
              {demo ? 'Demonstração com dados inventados.' : pronto ? 'Sem conexão. Mostrando os últimos dados abertos.' : 'Não consegui abrir seus lançamentos.'}
              <button type="button" onClick={demo ? sair : ler} className="min-h-11 shrink-0 font-semibold underline">{demo ? 'Sair' : 'Tentar de novo'}</button>
            </p>
          )}
          <main>{pronto ? <Tela /> : !semConexao && <p className="py-20 text-center text-fraco">Abrindo seus lançamentos…</p>}</main>
        </div>
      </div>

      <nav aria-label="Telas" className="fixed inset-x-0 bottom-0 z-20 border-t border-linha bg-cartao pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid h-17 max-w-lg grid-cols-5 items-center">
          {[...MENU.slice(0, 2), null, ...MENU.slice(2)].map((m) => m ? (
            <button key={m[0]} type="button" onClick={() => ir(m[0])} aria-current={tela === m[0] ? 'page' : undefined} className={`grid h-full content-center justify-items-center gap-1 text-[13px] leading-none font-medium ${tela === m[0] ? 'text-marca-texto' : 'text-fraco'}`}>{(() => { const I = m[2]; return <I size={23} aria-hidden="true" /> })()}{m[1]}</button>
          ) : (
            <button key="mais" type="button" disabled={!pronto} onClick={() => setFolha({ tipo: 'lancar' })} aria-label="Lançar" id="lancar" className="mx-auto -mt-7 grid size-15 place-items-center rounded-full bg-marca text-sobre-marca ring-6 ring-fundo active:brightness-110"><Plus size={28} strokeWidth={2.4} /></button>
          ))}
        </div>
      </nav>

      {folha?.tipo === 'lancar' && <FolhaLancar key={folha.item?.id || 'novo'} {...folha} aoFechar={fechar} />}
      {folha?.tipo === 'divida' && <FolhaDivida key={folha.id || 'nova'} {...folha} aoFechar={fechar} />}
      {folha?.tipo === 'pagar' && <FolhaPagar key={folha.id} {...folha} aoFechar={fechar} />}
      {folha?.tipo === 'cartao' && <FolhaCartao key={folha.id || 'novo'} {...folha} aoFechar={fechar} />}
      {folha?.tipo === 'fatura' && <FolhaFatura key={folha.id + folha.mes} {...folha} aoFechar={fechar} />}
      {folha?.tipo === 'categoria' && <FolhaCategoria key={folha.id || 'nova'} {...folha} aoFechar={fechar} />}

      {aviso && (
        <div role="status" id="aviso" className="fixed inset-x-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex min-h-14 max-w-md items-center justify-between gap-3 rounded-2xl bg-texto py-1 pr-2 pl-4 font-medium text-fundo lg:bottom-8">
          <span>{aviso.texto}</span>
          {aviso.desfazer && <button type="button" onClick={aviso.desfazer} className="min-h-11 shrink-0 rounded-xl px-3 font-semibold underline">Desfazer</button>}
        </div>
      )}
      </div>
    </Contexto.Provider>
  )
}
