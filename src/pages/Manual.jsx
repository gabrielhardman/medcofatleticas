import { useState } from 'react'

// Conteúdo do Manual do Monitoramento – Atlética. Para mudar o texto, edite este arquivo.

const MSG_INICIO = `A parceria entre a MedCof e a sua atlética já está em andamento (contrato até xx/xx/202x), e estamos realizando o mapeamento das publicações feitas até o momento.
Pedimos que, por gentileza, preencham os espaços abaixo com os links das publicações feitas até agora para validação.

🎥 Reels
${Array.from({ length: 12 }, (_, i) => `Reels ${i + 1}:\n`).join('\n')}`

const MSG_SEM_DESTAQUE = 'Vimos que vocês não possuem um destaque para a MedCof. Poderiam, por gentileza, criar um e colocar os stories que já fizeram lá? Isso facilita bastante o monitoramento.'
const MSG_COM_DESTAQUE = 'Vimos que vocês já possuem um destaque para a MedCof. Pedimos, por gentileza, que mantenham ele sempre atualizado, para facilitar o monitoramento.'

function Copiavel({ titulo, texto }) {
  const [ok, setOk] = useState(false)
  async function copiar() {
    try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 1800) } catch { /* sem permissão */ }
  }
  return (
    <div style={{ background: 'var(--fundo)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: 14 }}>{titulo}</strong>
        <button className="btn" style={{ minHeight: 38, padding: '0 14px' }} onClick={copiar}>{ok ? 'Copiado ✓' : 'Copiar'}</button>
      </div>
      <p style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.55, maxHeight: 220, overflowY: 'auto' }}>{texto}</p>
    </div>
  )
}

function Secao({ n, titulo, children }) {
  return (
    <section className="cartao" style={{ gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {n && <span style={{ flex: 'none', width: 36, height: 36, borderRadius: 10, background: 'var(--vermelho)', color: '#fff', display: 'grid', placeItems: 'center', fontFamily: 'var(--fonte-titulo)', fontWeight: 700 }}>{n}</span>}
        <h2>{titulo}</h2>
      </div>
      {children}
    </section>
  )
}

const P = ({ children }) => <p style={{ margin: 0, lineHeight: 1.6 }}>{children}</p>
const Lista = ({ itens, numerada }) => {
  const Tag = numerada ? 'ol' : 'ul'
  return <Tag style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6, lineHeight: 1.55 }}>{itens.map((i, k) => <li key={k}>{i}</li>)}</Tag>
}
const Destaque = ({ children, cor = 'amarelo' }) => (
  <div style={{ background: cor === 'vermelho' ? 'var(--aviso-vermelho)' : 'var(--aviso-amarelo)', borderRadius: 12, padding: '12px 16px', lineHeight: 1.55 }}>{children}</div>
)

const FAQ = [
  ['A atlética tem cupom de desconto?', 'Não. As atléticas não são canais ativos de vendas. Pontualmente, podem ser incluídas em promoções específicas, que serão avisadas previamente.'],
  ['Os integrantes da atlética têm desconto?', 'Atualmente, apenas os DIRETORES das atléticas possuem desconto de 25%, mediante envio da lista atualizada da diretoria. Associados não possuem esse benefício.'],
  ['A atlética pode pedir patrocínio para outras ações além do contrato?', 'Sim, desde que esteja com o conteúdo em dia. Apoios pontuais (eventos interturmas ou ajuda de custo) podem ocorrer ao longo do ano. Caso a atlética não esteja em dia, o pedido deve ser recusado de forma gentil, reforçando que o apoio pode ser considerado após a regularização dos conteúdos.'],
  ['Nós patrocinamos baterias, CAs e comissões de formatura?', 'Ainda estamos estruturando isso. No momento, a resposta é “depende”. Depende da bateria e depende do CA. Sobre as comissões de formaturas, estamos colhendo propostas para que possamos entender como vamos atuar e de que forma vamos patrocinar esses eventos.'],
]

export default function Manual() {
  return (
    <>
      <header className="topo">
        <div>
          <h1>Manual do monitoramento</h1>
          <p className="legenda">Atlética · passo a passo, critérios e dúvidas frequentes</p>
        </div>
      </header>

      <Secao n="1" titulo="Cheguei no grupo do WhatsApp, o que devo fazer?">
        <P>Verifique se, na descrição do grupo, existe a lista onde a atlética deve inserir os links de cada Reels.</P>
        <Copiavel titulo="Mensagem padrão para envio no grupo" texto={MSG_INICIO} />
      </Secao>

      <Secao n="2" titulo="Monitoramento dos Stories">
        <P>Como os stories somem após 24 horas, o ideal é que todas as atléticas tenham um destaque com o nome <strong>“MedCof”</strong>, para facilitar o monitoramento.</P>
        <P>Quase todas atléticas possuem isso em contrato, mas não todas. Nesses casos, solicite gentilmente, conforme os exemplos abaixo, de acordo com a situação da atlética.</P>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          <Copiavel titulo="Quando não há destaque" texto={MSG_SEM_DESTAQUE} />
          <Copiavel titulo="Quando já há destaque" texto={MSG_COM_DESTAQUE} />
        </div>
      </Secao>

      <Secao n="3" titulo="Rotina de monitoramento">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ fontSize: 17 }}>Cenário ideal</h3>
            <Lista numerada itens={[
              'A atlética envia o vídeo para aprovação prévia.',
              'Você verifica se o conteúdo atende aos critérios.',
              'Caso reprovado, aponte as correções necessárias.',
              'Caso aprovado, libere para postagem.',
              'Após a postagem, a atlética deve avisar no grupo.',
              'A própria atlética deve preencher a lista do Item 1, fixada na descrição do grupo.',
              'Você deve ir até a página da atlética no Notion e atualizar a contagem na aba “NÚMERO DE REELS”.',
              'Pronto, o processo estará finalizado.',
            ]} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ fontSize: 17 }}>Cenário mais recorrente</h3>
            <P>Na maioria das vezes, as atléticas postam, mas esquecem de avisar no grupo.</P>
            <P>Por isso, o monitoramento deve ser feito <strong>atlética por atlética</strong>.</P>
            <P>Utilize a lista do Notion e clique no link de cada atlética para verificar se houve postagem de um novo Reels.</P>
          </div>
        </div>

        <h3 style={{ fontSize: 17, marginTop: 8 }}>Critérios de validação</h3>
        <Lista itens={[
          <>O vídeo deve conter o <strong>logo da MedCof</strong>, podendo permanecer fixo ao longo de todo o vídeo, ou aparecer no final.</>,
          <>Na legenda da postagem, deve haver <strong>@grupomedcof</strong> pelo menos uma vez quando o curso for mencionado. Além disso, deve conter e marcar também o <strong>@plantaoesportivocof</strong>.</>,
        ]} />

        <h3 style={{ fontSize: 17, marginTop: 8 }}>Observações importantes</h3>
        <Lista itens={[
          'Não é obrigatório que exista exatamente um Reels por mês.',
          'Muitas atléticas possuem conteúdos atrasados e podem deixar de postar em algum mês, ou postar mais de um Reels em outro mês.',
        ]} />
        <Destaque>
          O principal critério é o <strong>número total de Reels que a atlética deveria ter postado até o mês atual</strong>.
          <br />Exemplo: até o mês presente, a atlética deveria ter postado 9 reels e postou 7 → <strong>7/9</strong>.
        </Destaque>
      </Secao>

      <Secao n="4" titulo="Relatório de atividades">
        <P>Semanalmente, deve ser enviado um relatório simples das atividades realizadas para <strong>Gabriel Diniz</strong>. O objetivo é apenas acompanhar:</P>
        <Lista itens={['como está o monitoramento;', 'o andamento das demandas.']} />
        <P>Estarei presente em todos os grupos pelo número <strong>“Atléticas MedCof”</strong>, para apoio e esclarecimento de dúvidas mais complexas. Além disso, enviarei mensagens prontas para serem disparadas nos grupos quando necessário.</P>
      </Secao>

      <Secao n="5" titulo="Monitoramento particular (opcional)">
        <P>Caso ache necessário, você pode criar um monitoramento pessoal, como uma planilha própria ou um documento individual. Esse monitoramento serve como dupla checagem.</P>
        <Destaque><strong>Importante:</strong> apenas o Notion será acompanhado oficialmente.</Destaque>
      </Secao>

      <Secao titulo="⚠️ Lembrete importante">
        <P>A parceria com as atléticas é de longo prazo. Com o tempo, vocês ganham confiança e criam proximidade com os representantes. Por isso:</P>
        <Lista itens={[
          'Sejam sempre gentis e educados;',
          'Lembrem-se de que eles são parceiros estratégicos e potenciais compradores;',
          'Nunca sabemos quando precisaremos de presidentes ou diretores em futuras negociações, renovações, indicações ou eventos (Intermeds, congressos ou B2B);',
          'Sejam sempre gentis e compreensivos, mesmo quando for difícil.',
        ]} />
        <Destaque cor="vermelho">
          <strong>Padronização na comunicação:</strong> “MedCof” se escreve com M e C maiúsculos. Evitar o uso da palavra “cursinho” ou “curso”, optar por <strong>“preparatório”</strong>.
        </Destaque>
      </Secao>

      <Secao titulo="Dúvidas frequentes">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {FAQ.map(([p, r]) => (
            <details key={p} style={{ background: 'var(--fundo)', borderRadius: 12, padding: '12px 16px' }}>
              <summary style={{ fontWeight: 700, cursor: 'pointer', lineHeight: 1.5 }}>{p}</summary>
              <p style={{ margin: '10px 0 0', lineHeight: 1.6 }}>{r}</p>
            </details>
          ))}
        </div>
      </Secao>
    </>
  )
}
