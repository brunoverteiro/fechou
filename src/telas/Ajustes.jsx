import { useRef } from 'react'
import { ChevronRight, Download, FileSpreadsheet, LogOut, Plus, Upload } from 'lucide-react'
import { baixar, lerBackup, textoBackup, textoPlanilha } from '../lib/backup'
import { hoje, moeda } from '../lib/dinheiro'
import { useApp } from '../partes/contexto'
import { Abas, Atalho, Cartao, Selo, Titulo } from '../partes/ui'

const PALETAS = [['azul', 'Azul', ['#2547f4', '#7ef0bf', '#12151c']], ['grafite', 'Grafite', ['#292b2f', '#c9cacd', '#d9a441']]]

const Item = ({ I, children, ...p }) => <button type="button" className="-mx-2 flex min-h-13 w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 text-left font-medium hover:bg-suave" {...p}><I size={21} className="text-fraco" aria-hidden="true" />{children}</button>

function Categorias({ tipo, titulo }) {
  const { visao, abrir } = useApp()
  return (
    <Cartao>
      <Titulo acao={<Atalho className="inline-flex items-center gap-1" onClick={() => abrir({ tipo: 'categoria', tipoCat: tipo })}><Plus size={18} />Criar</Atalho>}>{titulo}</Titulo>
      {Object.values(visao.cats).filter((c) => c.type === tipo && !c.off).map((c) => (
        <button key={c.id} type="button" onClick={() => abrir({ tipo: 'categoria', id: c.id })} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-suave">
          <Selo icone={c.icone} cor={c.cor} />
          <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.name}</span>{c.limit > 0 && <span className="block text-sm text-fraco">Limite de {moeda(c.limit)} por mês</span>}</span>
          <ChevronRight size={20} className="text-fraco" aria-hidden="true" />
        </button>
      ))}
    </Cartao>
  )
}

export default function Ajustes() {
  const { visao, itens, usuario, demo, sair, salvar, avisar, tema } = useApp()
  const arquivo = useRef(null)
  async function restaurar(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      const ch = lerBackup(await f.text())
      const n = Object.values(ch).filter((x) => x.kind !== 'cat').length
      await salvar({ ch, msg: `${n} ${n === 1 ? 'item restaurado' : 'itens restaurados'}` })
    } catch {
      avisar('Este arquivo não é um backup do Fechou.')
    }
  }
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
      <div className="grid grid-cols-1 gap-4 lg:gap-5">
        <Cartao>
          <Titulo>Aparência</Titulo>
          <Abas nome="Tema" opcoes={[['claro', 'Claro'], ['escuro', 'Escuro'], ['sistema', 'Automático']]} valor={tema.tema} aoMudar={tema.setTema} />
          <p className="mt-3 mb-4 text-sm text-fraco">Automático segue o tema do seu aparelho.</p>
          <div role="radiogroup" aria-label="Cores" className="grid grid-cols-2 gap-3">
            {PALETAS.map(([id, nome, cores]) => (
              <button key={id} type="button" role="radio" aria-checked={tema.paleta === id} onClick={() => tema.setPaleta(id)} className={`grid gap-2 rounded-2xl border-2 p-3 text-left font-medium ${tema.paleta === id ? 'border-marca' : 'border-linha hover:bg-suave'}`}>
                <span className="flex h-10 overflow-hidden rounded-xl" aria-hidden="true">{cores.map((c) => <i key={c} className="flex-1" style={{ background: c }} />)}</span>
                {nome}
              </button>
            ))}
          </div>
        </Cartao>
        <Cartao>
          <Titulo>Conta</Titulo>
          <p className="mb-2 break-words text-fraco">{demo ? 'Você está na demonstração. Nada aqui é salvo.' : `${usuario.email}. Seus lançamentos ficam nesta conta e só você os vê.`}</p>
          <Item I={LogOut} onClick={sair} id="sair">{demo ? 'Sair da demonstração' : 'Sair da conta'}</Item>
        </Cartao>
        <Cartao>
          <Titulo>Seus dados</Titulo>
          <Item I={FileSpreadsheet} onClick={() => baixar('gastos.csv', textoPlanilha(visao))} id="planilha">Baixar planilha (CSV)</Item>
          <Item I={Download} onClick={() => baixar(`backup-gastos-${hoje()}.json`, textoBackup(itens))} id="backup">Baixar backup</Item>
          <Item I={Upload} onClick={() => arquivo.current.click()}>Restaurar backup</Item>
          <input ref={arquivo} type="file" accept=".json,application/json" hidden onChange={restaurar} id="arquivo" />
        </Cartao>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:gap-5">
        <Categorias tipo="out" titulo="Categorias de gasto" />
        <Categorias tipo="in" titulo="Categorias de receita" />
      </div>
    </div>
  )
}
