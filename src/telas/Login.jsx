import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Botao, Campo } from '../partes/ui'

const ERROS = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Falta confirmar o e-mail. Abra o link que enviamos para você.',
  user_already_exists: 'Já existe uma conta com este e-mail. Toque em Já tenho conta.',
  weak_password: 'Senha fraca. Use pelo menos 8 caracteres.',
  same_password: 'Escolha uma senha diferente da atual.',
  signup_disabled: 'O cadastro de novas contas está fechado.',
  email_address_invalid: 'Confira o e-mail digitado.',
  email_address_not_authorized: 'O envio de e-mail só está liberado para o dono do projeto.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Tente de novo daqui a uma hora.',
  over_request_rate_limit: 'Muitas tentativas. Espere alguns minutos.',
}
const TEXTOS = {
  entrar: ['Entrar', 'Entrar'],
  criar: ['Criar conta', 'Criar conta'],
  esqueci: ['Recuperar senha', 'Enviar link'],
  nova: ['Nova senha', 'Salvar senha'],
}
const aqui = () => location.origin + location.pathname
// link de e-mail vencido volta com o erro no endereço
const avisoInicial = () => (/error_code=otp_expired|error=access_denied/.test(location.hash) ? { texto: 'Este link já venceu ou foi usado. Peça outro.', ruim: true } : null)

export default function Login({ novaSenha, aoVerExemplo }) {
  const [modoEscolhido, setModo] = useState('entrar')
  const modo = novaSenha ? 'nova' : modoEscolhido
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [aviso, setAviso] = useState(avisoInicial)
  const [enviando, setEnviando] = useState(false)
  const trocar = (m, a = null) => { setModo(m); setSenha(''); setAviso(a) }
  const ruim = (texto) => setAviso({ texto, ruim: true })

  async function enviar(e) {
    e.preventDefault()
    const em = email.trim()
    if (modo !== 'nova' && !/^\S+@\S+\.\S+$/.test(em)) return ruim('Digite seu e-mail.')
    if (modo !== 'esqueci' && !senha) return ruim('Digite a senha.')
    if ((modo === 'criar' || modo === 'nova') && senha.length < 8) return ruim('Use pelo menos 8 caracteres na senha.')
    setEnviando(true)
    setAviso(null)
    const { data, error } = await {
      entrar: () => supabase.auth.signInWithPassword({ email: em, password: senha }),
      criar: () => supabase.auth.signUp({ email: em, password: senha, options: { emailRedirectTo: aqui() } }),
      esqueci: () => supabase.auth.resetPasswordForEmail(em, { redirectTo: aqui() }),
      nova: () => supabase.auth.updateUser({ password: senha }),
    }[modo]()
    setEnviando(false)
    if (error) return ruim(ERROS[error.code] || (error.status ? 'Não deu certo. Tente de novo.' : 'Sem conexão com o servidor. Confira a internet.'))
    if (modo === 'esqueci') return trocar('entrar', { texto: 'Se este e-mail tiver conta, o link para criar outra senha chega em instantes.' })
    if (modo === 'criar' && !data.session) {
      if (data.user?.identities?.length === 0) return ruim(ERROS.user_already_exists)
      trocar('entrar', { texto: `Enviamos um link para ${em}. Abra para confirmar a conta e depois entre.` })
    }
  }

  const [titulo, botao] = TEXTOS[modo]
  const link = 'min-h-11 font-medium text-marca-texto hover:underline'
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <div className="relative flex min-h-52 flex-col justify-end overflow-hidden bg-[#2547f4] px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-7 text-white lg:min-h-0 lg:justify-start lg:p-14">
        <div aria-hidden="true" className="absolute top-0 right-6 bottom-0 flex items-end gap-3 lg:right-14 lg:gap-6">
          {['34%', '52%', '78%'].map((h, i) => <i key={h} className={`w-10 rounded-t-2xl bg-white lg:block lg:w-24 lg:rounded-t-4xl ${i ? '' : 'hidden'}`} style={{ height: h, opacity: 0.1 + i * 0.05 }} />)}
        </div>
        <h1 className="relative max-w-60 text-3xl leading-[1.05] font-semibold tracking-tight lg:max-w-md lg:text-6xl">Controle de gastos</h1>
        <p className="relative mt-2 max-w-56 text-white/90 lg:mt-4 lg:max-w-sm lg:text-lg">Veja para onde foi o dinheiro e o que ainda falta pagar.</p>
      </div>
      <div className="px-5 py-8 lg:grid lg:place-content-center">
        <form onSubmit={enviar} noValidate className="mx-auto grid w-full max-w-sm gap-5 lg:w-96">
          <h2 className="text-2xl font-semibold tracking-tight">{titulo}</h2>
          {modo !== 'nova' && <Campo rotulo="E-mail" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} id="email" />}
          {modo !== 'esqueci' && <Campo rotulo={modo === 'entrar' ? 'Senha' : 'Senha (8 caracteres ou mais)'} type="password" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} value={senha} onChange={(e) => setSenha(e.target.value)} id="senha" />}
          {aviso && <p role={aviso.ruim ? 'alert' : 'status'} className={aviso.ruim ? 'font-medium text-ruim' : 'text-texto'}>{aviso.texto}</p>}
          <Botao type="submit" disabled={enviando} className="min-h-14 text-lg">{enviando ? 'Só um momento…' : botao}</Botao>
          {modo !== 'nova' && (
            <div className="flex flex-wrap gap-x-6">
              {modo !== 'criar' && <button type="button" className={link} onClick={() => trocar('criar')}>Criar conta</button>}
              {modo !== 'entrar' && <button type="button" className={link} onClick={() => trocar('entrar')}>Já tenho conta</button>}
              {modo !== 'esqueci' && <button type="button" className={link} onClick={() => trocar('esqueci')}>Esqueci a senha</button>}
              <button type="button" className={link} onClick={aoVerExemplo}>Ver demonstração</button>
            </div>
          )}
        </form>
      </div>
    </main>
  )
}
