// Regras de negócio: quando sugerir reuniões e como rotular as coisas.

export const TIPOS = {
  a_pedido: { rotulo: 'A pedido', cor: 'azul' },
  '6_meses': { rotulo: '6 meses', cor: 'vermelho' },
  '3_meses': { rotulo: '3 meses', cor: 'amarelo' },
  troca_gestao: { rotulo: 'Troca de gestão', cor: 'roxo' },
  apresentacao: { rotulo: 'Apresentação', cor: 'azul' },
}

export const CORES_PILL = {
  vermelho: { background: 'var(--vermelho-claro)', color: 'var(--vermelho-escuro)' },
  amarelo: { background: 'var(--amarelo-fundo)', color: 'var(--amarelo-texto)' },
  azul: { background: 'var(--azul-fundo)', color: 'var(--azul-texto)' },
  roxo: { background: 'var(--roxo-fundo)', color: 'var(--roxo-texto)' },
  verde: { background: 'var(--verde-fundo)', color: 'var(--verde-texto)' },
  cinza: { background: '#EEEEF0', color: '#4A4C52' },
}

// Avaliação dos stories e suas cores.
export const STORIES_OPCOES = ['Muito boa', 'Boa', 'Irregular', 'Ruim']
export const STORIES_COR = { 'Muito boa': 'verde', 'Boa': 'azul', 'Irregular': 'amarelo', 'Ruim': 'vermelho' }

// Por quantos dias depois da data prevista a sugestão continua aparecendo.
const JANELA_ATRASO_DIAS = 60
// Quantos dias à frente o app já mostra sugestões.
const JANELA_FUTURO_DIAS = 100

const DIA = 86400000

function menosMeses(dataISO, meses) {
  const d = new Date(dataISO + 'T12:00:00')
  d.setMonth(d.getMonth() - meses)
  return d
}

// Gera as reuniões de 6 e 3 meses que ainda não foram marcadas.
export function sugestoes(atleticas, reunioes, hoje = new Date()) {
  const lista = []
  for (const a of atleticas) {
    if (!a.fim_contrato) continue
    for (const [tipo, meses] of [['6_meses', 6], ['3_meses', 3]]) {
      const alvo = menosMeses(a.fim_contrato, meses)
      const diff = (alvo - hoje) / DIA
      if (diff < -JANELA_ATRASO_DIAS || diff > JANELA_FUTURO_DIAS) continue
      // Uma reunião só aparece num lugar: se a atlética já tem reunião de balanço marcada
      // (6 ou 3 meses, qualquer data), ou já fez uma perto dessa data, não sugerimos outra.
      const jaTem = reunioes.some((r) => {
        if (r.atletica_id !== a.id || r.status === 'cancelada') return false
        if (r.tipo !== '6_meses' && r.tipo !== '3_meses') return false
        if (r.status === 'agendada' || r.tipo === tipo) return true
        return r.data && Math.abs(new Date(r.data) - alvo) <= JANELA_ATRASO_DIAS * DIA
      })
      if (jaTem) continue
      lista.push({ sugestao: true, atletica_id: a.id, atletica: a, tipo, alvo, atrasada: diff < 0 })
    }
  }
  return lista.sort((x, y) => x.alvo - y.alvo)
}

// Datas sem hora ("2027-05-12") são lidas ao meio-dia para não voltarem um dia no fuso do Brasil.
const paraData = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00:00') : new Date(d))

export const fmtData = (d) =>
  d ? paraData(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'

export const fmtDataHora = (d) =>
  new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export const fmtMes = (d) => {
  const s = new Date(d).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// "https://www.instagram.com/aaamedages/" -> "@aaamedages"
export function arrobaInsta(url) {
  if (!url) return null
  const m = url.match(/instagram\.com\/([^/?#]+)/i)
  return '@' + (m ? m[1] : url.replace(/^@/, ''))
}

// Meses de parceria entre início e fim do contrato.
// Sobra de 16 dias ou mais conta como mais um mês; 15 dias ou menos não conta.
export function mesesParceria(inicio, fim) {
  if (!inicio || !fim) return null
  const [a1, m1, d1] = inicio.split('-').map(Number)
  const [a2, m2, d2] = fim.split('-').map(Number)
  let meses = (a2 - a1) * 12 + (m2 - m1)
  let dias = d2 - d1
  if (dias < 0) {
    meses -= 1
    dias += new Date(a2, m2 - 1, 0).getDate() // dias do mês anterior ao fim
  }
  return dias >= 16 ? meses + 1 : meses
}

// Diferença exata em meses e dias entre duas datas (de <= ate).
function mesesDias(de, ate) {
  let meses = (ate.getFullYear() - de.getFullYear()) * 12 + (ate.getMonth() - de.getMonth())
  let dias = ate.getDate() - de.getDate()
  if (dias < 0) {
    meses -= 1
    dias += new Date(ate.getFullYear(), ate.getMonth(), 0).getDate()
  }
  return { meses, dias }
}

function textoMesesDias({ meses, dias }) {
  const partes = []
  if (meses) partes.push(`${meses} ${meses === 1 ? 'mês' : 'meses'}`)
  if (dias || !meses) partes.push(`${dias} ${dias === 1 ? 'dia' : 'dias'}`)
  return partes.join(' e ')
}

const hojeSemHora = () => { const h = new Date(); return new Date(h.getFullYear(), h.getMonth(), h.getDate()) }
const dataLocal = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d) }

// Tempo desde o início do contrato até hoje.
export function tempoDesdeInicio(inicio, ref) {
  if (!inicio) return null
  const hoje = ref ? dataLocal(ref) : hojeSemHora(), ini = dataLocal(inicio)
  if (ini > hoje) return { texto: `Começa em ${textoMesesDias(mesesDias(hoje, ini))}`, futuro: true }
  const md = mesesDias(ini, hoje)
  return { ...md, texto: textoMesesDias(md) }
}

// Tempo de hoje até o fim do contrato.
export function tempoParaFim(fim, ref) {
  if (!fim) return null
  const hoje = ref ? dataLocal(ref) : hojeSemHora(), f = dataLocal(fim)
  if (f < hoje) return { texto: `Encerrado há ${textoMesesDias(mesesDias(f, hoje))}`, encerrado: true }
  const md = mesesDias(hoje, f)
  return { ...md, texto: textoMesesDias(md) }
}

// Status da atlética: opções da caixa suspensa e suas cores.
export const STATUS = {
  'Concluído': { background: 'var(--verde-fundo)', color: 'var(--verde-texto)', borderColor: '#9FD3AE' },
  'Reunião marcada': { background: 'var(--vermelho-claro)', color: 'var(--vermelho-escuro)', borderColor: '#E9A6AA' },
  'Agendar reunião': { background: 'var(--amarelo-fundo)', color: 'var(--amarelo-texto)', borderColor: '#EBC777' },
}

// Reels que a atlética já devia ter postado: meses completos desde o início (sempre para baixo).
// Padrão: 1 reels por mês. Com regra própria (ex.: 4 ou 8 por ano), conta por semestre (ver abaixo).
// Depois do fim do contrato, para de contar.
export function reelsDevidos(a, ref) {
  if (!a.inicio_contrato) return null
  const hoje = ref ? dataLocal(ref) : hojeSemHora()
  const ini = dataLocal(a.inicio_contrato)
  if (ini > hoje) return 0
  const ate = a.fim_contrato && dataLocal(a.fim_contrato) < hoje ? dataLocal(a.fim_contrato) : hoje
  const { meses } = mesesDias(ini, ate)
  if (!a.reels_por_ano) return meses
  // Regra própria (ex.: 4 ou 8 por ano): a cota é por semestre e conta inteira assim que o semestre começa.
  // Ex.: 4/ano → 2 no 1º semestre, 4 no 2º; 8/ano → 4 no 1º semestre, 8 no 2º.
  const porSemestre = a.reels_por_ano / 2
  let semestres = Math.floor(meses / 6) + 1
  if (a.fim_contrato) {
    const total = mesesDias(ini, dataLocal(a.fim_contrato)).meses
    semestres = Math.min(semestres, Math.max(1, Math.ceil(total / 6)))
  }
  return Math.floor(semestres * porSemestre)
}

// Pendência de reels: quando faltam 3 ou mais (ex.: 2/5 é pendência, 3/5 não).
export const LIMITE_PENDENCIA_REELS = 3
export function reelsFaltando(a) {
  const devidos = reelsDevidos(a)
  if (devidos === null) return 0
  return Math.max(0, devidos - (a.reels_postados ?? 0))
}
export const temPendenciaReels = (a) => reelsFaltando(a) >= LIMITE_PENDENCIA_REELS

// Semanas completas de parceria, do início do contrato até hoje (ou até o fim, se já acabou). Sempre para baixo.
export function semanasParceria(a, ref) {
  if (!a.inicio_contrato) return null
  const hoje = ref ? dataLocal(ref) : hojeSemHora()
  const ini = dataLocal(a.inicio_contrato)
  if (ini > hoje) return 0
  const ate = a.fim_contrato && dataLocal(a.fim_contrato) < hoje ? dataLocal(a.fim_contrato) : hoje
  return Math.floor(Math.round((ate - ini) / 86400000) / 7)
}
