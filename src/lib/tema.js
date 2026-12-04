// Modo claro/noturno: guardado neste navegador e aplicado no <html data-tema="...">.
const CHAVE = 'medcof-tema'

export function temaSalvo() {
  try { return localStorage.getItem(CHAVE) || 'claro' } catch { return 'claro' }
}

export function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema
  try { localStorage.setItem(CHAVE, tema) } catch { /* sem armazenamento: vale só nesta visita */ }
}
