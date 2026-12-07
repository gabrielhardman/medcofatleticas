import { supabase } from './supabase'

// Chave pública do servidor de notificações (a privada fica só no Supabase).
const CHAVE_PUBLICA = 'BPuAqbzucVu0TeUXM6dBF2JvX6qylc2kp-__tNblBexeHcO0lVmQzpYq_1QpsnIC3UwlE6oo4KveAERzCfPN408'

export const suportaPush = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const ehInstalado = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
// No iPhone as notificações só funcionam com o app adicionado à Tela de Início.
export const precisaInstalar = () => ehIOS() && !ehInstalado()

export function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}

function chaveEmBytes(base64) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4)
  const bin = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function salvarInscricao(sub) {
  const j = sub.toJSON()
  const { error } = await supabase.from('push_inscricoes')
    .upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'dono,endpoint' })
  if (error) throw new Error('Não foi possível salvar este aparelho: ' + error.message)
}

async function inscricaoAtual() {
  if (!suportaPush()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? reg.pushManager.getSubscription() : null
}

// 'ativas' | 'desativadas' | 'bloqueadas' | 'instalar' | 'sem-suporte'
export async function estadoNotificacoes() {
  if (precisaInstalar()) return 'instalar'
  if (!suportaPush()) return 'sem-suporte'
  if (Notification.permission === 'denied') return 'bloqueadas'
  const sub = Notification.permission === 'granted' ? await inscricaoAtual() : null
  if (!sub) return 'desativadas'
  salvarInscricao(sub).catch(() => {}) // mantém o aparelho ligado à conta atual
  return 'ativas'
}

export async function ativarNotificacoes() {
  // O pedido de permissão precisa vir logo do toque no botão (exigência do iPhone).
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') throw new Error('Permissão negada. Libere as notificações do app nos Ajustes do celular.')
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(CHAVE_PUBLICA) }))
  await salvarInscricao(sub)
}

export async function desativarNotificacoes() {
  const sub = await inscricaoAtual()
  if (!sub) return
  await supabase.from('push_inscricoes').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}

export async function testarNotificacao() {
  const { data, error } = await supabase.functions.invoke('notificacoes', { body: { acao: 'teste' } })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).erro || msg } catch { /* sem corpo */ }
    throw new Error(msg)
  }
  return data
}
