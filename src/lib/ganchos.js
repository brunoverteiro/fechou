import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { dadosDeExemplo } from './exemplo'

/* ---------- login ---------- */
export function useSessao() {
  const [sessao, setSessao] = useState({ fase: 'carregando' })
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento, s) =>
      // o setTimeout tira a mudança de dentro do aviso, como a biblioteca pede
      setTimeout(() => {
        setSessao((antes) => {
          if (evento === 'PASSWORD_RECOVERY') return { fase: 'nova-senha' }
          if (antes.fase === 'nova-senha' && evento !== 'USER_UPDATED' && evento !== 'SIGNED_OUT') return antes
          if (!s) return { fase: 'fora' }
          if (antes.fase === 'dentro' && antes.usuario.id === s.user.id) return antes
          return { fase: 'dentro', usuario: s.user }
        })
      }, 0),
    )
    return () => data.subscription.unsubscribe()
  }, [])
  return sessao
}

/* ---------- dados ----------
   Lê os itens da pessoa no Supabase e guarda uma cópia no navegador para abrir rápido.
   uid = null é o modo de demonstração: tudo fica só na memória. */
export const chaveCopia = (uid) => `controle-de-gastos-v1:${uid}`

export function useDados(uid) {
  const [itens, setItens] = useState(() => (uid ? null : dadosDeExemplo()))
  const [semConexao, setSemConexao] = useState(false)
  const r = useRef({ d: itens, mudancas: 0, lidoEm: 0, vivo: true })

  const mostrar = useCallback((d) => {
    r.current.d = d
    setItens(d)
  }, [])

  const copiar = useCallback(() => {
    try { localStorage.setItem(chaveCopia(uid), JSON.stringify(r.current.d)) } catch { /* sem espaço: segue sem a cópia */ }
  }, [uid])

  const ler = useCallback(async () => {
    if (!uid) return
    const antes = r.current.mudancas
    const d = {}
    for (let i = 0; ; i += 1000) {
      const { data, error } = await supabase.from('itens').select('id,doc').order('id').range(i, i + 999)
      if (!r.current.vivo) return
      if (error) return setSemConexao(true)
      for (const x of data) d[x.id] = x.doc
      if (data.length < 1000) break
    }
    if (antes !== r.current.mudancas) return ler() // salvou algo durante a leitura: lê de novo
    r.current.lidoEm = Date.now()
    setSemConexao(false)
    mostrar(d)
    copiar()
  }, [uid, mostrar, copiar])

  useEffect(() => {
    r.current.vivo = true
    if (!uid) return
    try {
      const copia = JSON.parse(localStorage.getItem(chaveCopia(uid)))
      if (copia) mostrar(copia)
    } catch { /* cópia inválida: espera o servidor */ }
    ler()
    const voltou = () => { if (!document.hidden && Date.now() - r.current.lidoEm > 5000) ler() }
    document.addEventListener('visibilitychange', voltou)
    window.addEventListener('online', ler)
    return () => {
      r.current.vivo = false
      document.removeEventListener('visibilitychange', voltou)
      window.removeEventListener('online', ler)
    }
  }, [uid, ler, mostrar])

  // Aplica { id: item ou null }. Mostra na hora e desfaz se o servidor recusar.
  const gravar = useCallback(async (ch) => {
    const misturar = (m) => {
      const d = { ...r.current.d }
      for (const id in m) m[id] ? (d[id] = m[id]) : delete d[id]
      mostrar(d)
    }
    const antes = {}
    for (const id in ch) antes[id] = r.current.d?.[id] || null
    misturar(ch)
    if (!uid) return antes
    r.current.mudancas++
    const novos = Object.keys(ch).filter((id) => ch[id]).map((id) => ({ user_id: uid, id, doc: ch[id] }))
    const apagados = Object.keys(ch).filter((id) => !ch[id])
    let erro = null
    for (let i = 0; i < novos.length && !erro; i += 500)
      erro = (await supabase.from('itens').upsert(novos.slice(i, i + 500), { onConflict: 'user_id,id' })).error
    for (let i = 0; i < apagados.length && !erro; i += 100)
      erro = (await supabase.from('itens').delete().in('id', apagados.slice(i, i + 100))).error
    r.current.mudancas++
    if (erro) {
      misturar(antes)
      throw erro
    }
    copiar()
    return antes
  }, [uid, mostrar, copiar])

  return { itens, gravar, ler, semConexao }
}

/* ---------- tema ----------
   tema = claro, escuro ou sistema. paleta = grafite (padrão) ou azul. Os dois ficam guardados no aparelho. */
const lembrar = (chave, padrao) => {
  try { return localStorage.getItem(chave) || padrao } catch { return padrao }
}
export function useTema() {
  const [tema, setTema] = useState(() => lembrar('tema', 'sistema'))
  const [paleta, setPaleta] = useState(() => (lembrar('cores', 'grafite') === 'azul' ? 'azul' : 'grafite'))
  const [sistemaEscuro, setSistemaEscuro] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)')
    const f = (e) => setSistemaEscuro(e.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  const escuro = tema === 'escuro' || (tema === 'sistema' && sistemaEscuro)
  useEffect(() => {
    const raiz = document.documentElement
    raiz.classList.toggle('escuro', escuro)
    raiz.classList.toggle('grafite', paleta === 'grafite')
    // ícone da aba, do atalho e do app instalado
    const pasta = `${import.meta.env.BASE_URL}icones/${paleta}${escuro ? '-escuro' : ''}`
    document.querySelectorAll('link[data-icone]').forEach((l) => l.setAttribute('href', `${pasta}/${l.dataset.icone}`))
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(raiz).getPropertyValue('--fundo').trim()
    try {
      localStorage.setItem('tema', tema)
      localStorage.setItem('cores', paleta)
      localStorage.removeItem('paleta') // nome antigo, que guardava o azul sem a pessoa escolher
    } catch { /* segue sem lembrar */ }
  }, [tema, paleta, escuro])
  return { tema, setTema, paleta, setPaleta, escuro }
}

/* ---------- telas pelo endereço (#/extrato) ---------- */
const TELAS = ['inicio', 'extrato', 'contas', 'ajustes']
const lerTela = () => {
  const t = location.hash.replace(/^#\//, '')
  return TELAS.includes(t) ? t : 'inicio'
}
export function useTela() {
  const [tela, setTela] = useState(lerTela)
  useEffect(() => {
    const f = () => setTela(lerTela())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const ir = useCallback((t) => {
    if (lerTela() !== t) location.hash = `/${t}`
    window.scrollTo(0, 0)
  }, [])
  return [tela, ir]
}
