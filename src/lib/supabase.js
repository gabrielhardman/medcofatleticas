import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja .env.example).')
}

// "Lembrar de mim": com a opção ligada, o login fica guardado no aparelho (localStorage)
// e o app abre direto. Desligada, o login dura só até fechar o app/aba (sessionStorage).
const CHAVE_LEMBRAR = 'medcof-lembrar'

export function lembrarDeMim() {
  try { return localStorage.getItem(CHAVE_LEMBRAR) !== 'nao' } catch { return true }
}

export function definirLembrar(valor) {
  try { localStorage.setItem(CHAVE_LEMBRAR, valor ? 'sim' : 'nao') } catch { /* sem armazenamento */ }
}

const armazenamento = {
  getItem: (k) => {
    try { return localStorage.getItem(k) ?? sessionStorage.getItem(k) } catch { return null }
  },
  setItem: (k, v) => {
    try {
      if (lembrarDeMim()) { localStorage.setItem(k, v); sessionStorage.removeItem(k) }
      else { sessionStorage.setItem(k, v); localStorage.removeItem(k) }
    } catch { /* sem armazenamento */ }
  },
  removeItem: (k) => {
    try { localStorage.removeItem(k); sessionStorage.removeItem(k) } catch { /* sem armazenamento */ }
  },
}

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing', {
  auth: { storage: armazenamento, persistSession: true, autoRefreshToken: true },
})
