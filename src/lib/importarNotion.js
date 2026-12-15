import JSZip from 'jszip'

// Lê um CSV (com aspas, vírgulas e quebras de linha dentro dos campos).
export function lerCSV(texto) {
  const linhas = []
  let campo = '', linha = [], aspas = false
  texto = texto.replace(/^﻿/, '')
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++ }
      else if (c === '"') aspas = false
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === ',') { linha.push(campo); campo = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      linha.push(campo); linhas.push(linha); linha = []; campo = ''
    } else campo += c
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha) }
  const [cab, ...resto] = linhas.filter((l) => l.some((x) => x.trim()))
  if (!cab) return []
  const nomes = cab.map((h) => h.trim().toLowerCase())
  return resto.map((l) => Object.fromEntries(nomes.map((h, i) => [h, (l[i] ?? '').trim()])))
}

// Aceita o .zip exportado do Notion ou o .csv direto.
export async function lerArquivo(arquivo) {
  if (/\.zip$/i.test(arquivo.name)) {
    const zip = await JSZip.loadAsync(arquivo)
    let csvs = Object.values(zip.files).filter((f) => !f.dir && /\.csv$/i.test(f.name))
    // Zip dentro de zip (o Notion às vezes faz isso)
    if (!csvs.length) {
      for (const f of Object.values(zip.files)) {
        if (/\.zip$/i.test(f.name)) {
          const inner = await JSZip.loadAsync(await f.async('blob'))
          csvs.push(...Object.values(inner.files).filter((g) => !g.dir && /\.csv$/i.test(g.name)))
        }
      }
    }
    if (!csvs.length) throw new Error('Não encontrei nenhum arquivo .csv dentro do .zip.')
    const principal = csvs.find((f) => !/_all\.csv$/i.test(f.name)) ?? csvs[0]
    return lerCSV(await principal.async('string'))
  }
  return lerCSV(await arquivo.text())
}

const pega = (r, ...nomes) => {
  for (const n of nomes) {
    const v = r[n.toLowerCase()]
    if (v) return v
  }
  return ''
}
const dataBR = (v) => {
  const m = (v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null
}
const STATUS = (v) => {
  const s = (v || '').toLowerCase()
  if (!s) return null
  if (s.startsWith('conclu')) return 'Concluído'
  if (s.includes('reuni') && !s.includes('agendar')) return 'Reunião marcada'
  return 'Agendar reunião'
}

// Converte uma linha do banco "Minhas atléticas" do Notion para uma atlética do site.
// CPF/CNPJ e valores recebidos ficam de fora de propósito.
export function linhaParaAtletica(r, i) {
  const nomeBruto = pega(r, 'nome', 'name', 'atlética', 'atletica')
  if (!nomeBruto) return null
  const num = nomeBruto.match(/^\s*(\d+)\s*-?\s*/)
  const reels = pega(r, 'porcentagem reels', 'reels').match(/(\d+)\s*\/\s*(\d+)/)
  const stories = pega(r, 'stories')
  return {
    numero: num ? Number(num[1]) : i + 1,
    nome: nomeBruto.replace(/^\s*\d+\s*-?\s*/, '').trim() || nomeBruto,
    instagram: pega(r, 'insta', 'instagram') || null,
    status: STATUS(pega(r, 'status')),
    faculdade: pega(r, 'faculdade') || null,
    cidade: pega(r, 'cidade') || null,
    estado: pega(r, 'estado', 'uf') || null,
    responsavel: pega(r, 'responsavel', 'responsável') || null,
    telefone: pega(r, 'telefone') || null,
    tipo: pega(r, 'tipo', 'plano') || null,
    inicio_contrato: dataBR(pega(r, 'início do contrato', 'inicio do contrato', 'início')),
    fim_contrato: dataBR(pega(r, 'final do contrato', 'fim do contrato', 'final')),
    reels_postados: reels ? Number(reels[1]) : null,
    stories: ['Muito boa', 'Boa', 'Irregular', 'Ruim'].includes(stories) ? stories : null, // avaliação nova; o resto começa em branco
    entregaveis: pega(r, 'entregáveis', 'entregaveis') || null,
    contrato_url: pega(r, 'contrato') || null,
    pendencias: null, // começa em branco: é o campo de pendências
    integrantes: pega(r, 'integrantes atlética', 'integrantes atletica', 'integrantes')
      .split('\n').map((l) => l.replace(/^\s*[•\-]\s*/, '').trim()).filter(Boolean).join('\n') || null,
  }
}
