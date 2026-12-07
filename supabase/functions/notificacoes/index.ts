// Função "notificacoes" (Supabase Edge Function)
// - Chamada a cada 5 minutos pelo agendador do banco (pg_cron): envia os avisos das reuniões
//   (12h no dia da reunião e 1h antes) para os aparelhos inscritos.
// - Chamada pelo botão "Testar notificação" do site: envia um aviso de teste para o próprio usuário.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const FUSO = 'America/Sao_Paulo'
const TIPOS: Record<string, string> = {
  a_pedido: 'A pedido', '6_meses': '6 meses', '3_meses': '3 meses', troca_gestao: 'Troca de gestão', apresentacao: 'Apresentação',
}
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

let config: Record<string, string> | null = null
async function lerConfig() {
  if (config) return config
  const { data, error } = await admin.from('config_privada').select('chave, valor')
  if (error) throw error
  config = Object.fromEntries((data ?? []).map((l) => [l.chave, l.valor]))
  webpush.setVapidDetails('https://medcofatleticas.vercel.app', config.vapid_publica, config.vapid_privada)
  return config
}

type Inscricao = { id: number; endpoint: string; p256dh: string; auth: string }

async function enviar(inscricoes: Inscricao[], aviso: Record<string, string>) {
  let enviadas = 0
  const erros: string[] = []
  for (const i of inscricoes) {
    try {
      await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, JSON.stringify(aviso), { TTL: 3600 })
      enviadas++
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode
      // 404/410: o aparelho cancelou a inscrição (app apagado, permissão retirada) → remove
      if (status === 404 || status === 410) await admin.from('push_inscricoes').delete().eq('id', i.id)
      erros.push(`${status ?? ''} ${(e as Error).message}`.trim())
    }
  }
  return { enviadas, erros }
}

async function inscricoesDe(dono: string) {
  const { data } = await admin.from('push_inscricoes').select('id, endpoint, p256dh, auth').eq('dono', dono)
  return (data ?? []) as Inscricao[]
}

const diaSP = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(d) // AAAA-MM-DD
const horaSP = (d: Date) => new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' }).format(d)
const hora24SP = (d: Date) => Number(new Intl.DateTimeFormat('en-US', { timeZone: FUSO, hour: 'numeric', hourCycle: 'h23' }).format(d))

async function rodarAgendadas() {
  const agora = new Date()
  const ate = new Date(agora.getTime() + 36 * 3600 * 1000)
  const { data, error } = await admin.from('reunioes')
    .select('id, dono, data, tipo, aviso_12h_em, aviso_1h_em, atleticas(nome)')
    .eq('status', 'agendada').eq('notificar', true)
    .gt('data', agora.toISOString()).lte('data', ate.toISOString())
  if (error) throw error
  const reunioes = (data ?? []).map((r) => ({ ...r, quando: new Date(r.data), nome: (r.atleticas as { nome?: string } | null)?.nome ?? 'Atlética' }))
  const resumo = { umaHora: 0, meioDia: 0, erros: [] as string[] }

  // 1h antes
  for (const r of reunioes) {
    if (r.aviso_1h_em || r.quando.getTime() - agora.getTime() > 60 * 60 * 1000) continue
    const res = await enviar(await inscricoesDe(r.dono), {
      title: 'Reunião em 1 hora',
      body: `${r.nome} · ${TIPOS[r.tipo] ?? r.tipo} às ${horaSP(r.quando)}`,
      url: '/reunioes', tag: `reuniao-1h-${r.id}`,
    })
    await admin.from('reunioes').update({ aviso_1h_em: agora.toISOString() }).eq('id', r.id)
    resumo.umaHora += res.enviadas; resumo.erros.push(...res.erros)
  }

  // 12h do dia da reunião (um aviso por pessoa, listando as reuniões de hoje)
  if (hora24SP(agora) === 12) {
    const hoje = diaSP(agora)
    const porDono: Record<string, typeof reunioes> = {}
    for (const r of reunioes) if (!r.aviso_12h_em && diaSP(r.quando) === hoje) (porDono[r.dono] ??= []).push(r)
    for (const [dono, lista] of Object.entries(porDono)) {
      lista.sort((a, b) => a.quando.getTime() - b.quando.getTime())
      const res = await enviar(await inscricoesDe(dono), {
        title: lista.length === 1 ? 'Você tem reunião hoje' : `Você tem ${lista.length} reuniões hoje`,
        body: lista.map((r) => `${horaSP(r.quando)} · ${r.nome} (${TIPOS[r.tipo] ?? r.tipo})`).join('\n'),
        url: '/reunioes', tag: `reunioes-hoje-${hoje}`,
      })
      await admin.from('reunioes').update({ aviso_12h_em: agora.toISOString() }).in('id', lista.map((r) => r.id))
      resumo.meioDia += res.enviadas; resumo.erros.push(...res.erros)
    }
  }
  return resumo
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const cfg = await lerConfig()
    const corpo = await req.json().catch(() => ({}))

    if (corpo.acao === 'teste') {
      const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
      const { data, error } = await admin.auth.getUser(token)
      if (error || !data.user) return json({ erro: 'Faça login de novo.' }, 401)
      const inscricoes = await inscricoesDe(data.user.id)
      if (!inscricoes.length) return json({ erro: 'Nenhum aparelho com notificações ativadas.' }, 400)
      const res = await enviar(inscricoes, {
        title: 'Notificação de teste', body: 'Tudo certo! As notificações do MedCof Atléticas estão funcionando.',
        url: '/', tag: 'teste',
      })
      return json({ ...res, aparelhos: inscricoes.length }, res.enviadas ? 200 : 502)
    }

    if (cfg.cron_segredo && req.headers.get('x-cron-segredo') === cfg.cron_segredo) return json(await rodarAgendadas())
    return json({ erro: 'Não autorizado' }, 401)
  } catch (e) {
    return json({ erro: (e as Error).message }, 500)
  }
})
