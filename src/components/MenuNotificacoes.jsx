import { useEffect, useState } from 'react'
import { Icone } from './ui'
import { ativarNotificacoes, desativarNotificacoes, estadoNotificacoes, testarNotificacao } from '../lib/notificacoes'

const TEXTO_ESTADO = {
  ativas: 'Ativadas neste aparelho',
  desativadas: 'Desativadas neste aparelho',
  bloqueadas: 'Bloqueadas nos ajustes do celular',
  instalar: 'Adicione o app à Tela de Início',
  'sem-suporte': 'Este navegador não recebe notificações',
  carregando: 'Verificando…',
}

// Item "Notificações" do menu: ativar neste aparelho, desativar e testar.
export default function MenuNotificacoes() {
  const [aberto, setAberto] = useState(false)
  const [estado, setEstado] = useState('carregando')
  const [ocupado, setOcupado] = useState(false)
  const [msg, setMsg] = useState({ texto: '', ok: true })

  useEffect(() => { estadoNotificacoes().then(setEstado).catch(() => setEstado('sem-suporte')) }, [])

  async function executar(acao, sucesso) {
    setOcupado(true); setMsg({ texto: '', ok: true })
    try {
      const r = await acao()
      setMsg({ texto: typeof sucesso === 'function' ? sucesso(r) : sucesso, ok: true })
    } catch (e) {
      setMsg({ texto: e.message, ok: false })
    }
    setEstado(await estadoNotificacoes().catch(() => 'sem-suporte'))
    setOcupado(false)
  }

  const botao = { minHeight: 40, padding: '0 14px', fontSize: 14 }

  return (
    <>
      <button className="sair" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <Icone nome={estado === 'ativas' ? 'sino' : 'sino-off'} />
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          Notificações
          <span style={{ fontSize: 12, color: estado === 'ativas' ? 'var(--verde-texto)' : undefined }}>{TEXTO_ESTADO[estado]}</span>
        </span>
      </button>

      {aberto && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 12px 10px' }}>
          <p className="legenda" style={{ fontSize: 13, lineHeight: 1.45 }}>
            Aviso às 12h no dia de cada reunião e 1h antes dela. Para silenciar uma reunião, desligue o sininho em Reuniões futuras.
          </p>

          {estado === 'instalar' && (
            <p className="legenda" style={{ fontSize: 13, lineHeight: 1.45 }}>
              No iPhone, abra o site no Safari, toque em Compartilhar › Adicionar à Tela de Início e ative pelo app instalado.
            </p>
          )}
          {estado === 'bloqueadas' && (
            <p className="legenda" style={{ fontSize: 13, lineHeight: 1.45 }}>
              Libere em Ajustes › Notificações › MedCof Atléticas e volte aqui.
            </p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {estado === 'desativadas' && (
              <button className="btn" style={botao} disabled={ocupado}
                onClick={() => executar(ativarNotificacoes, 'Notificações ativadas ✓')}>Ativar neste aparelho</button>
            )}
            {estado === 'ativas' && (
              <button className="chip" disabled={ocupado}
                onClick={() => executar(desativarNotificacoes, 'Notificações desativadas neste aparelho.')}>Desativar</button>
            )}
            <button className="chip" disabled={ocupado || estado !== 'ativas'}
              onClick={() => executar(testarNotificacao, 'Enviada! Deve chegar em alguns segundos.')}>
              {ocupado ? 'Aguarde…' : 'Testar notificação'}
            </button>
          </div>

          {msg.texto && (
            <p role="status" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: msg.ok ? 'var(--verde-texto)' : 'var(--vermelho-escuro)' }}>{msg.texto}</p>
          )}
        </div>
      )}
    </>
  )
}
