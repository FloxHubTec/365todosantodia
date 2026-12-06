import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { Card } from '@/components/ui/Card';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';

type Resposta = 'aceitou' | 'recusou' | 'adiou';
const CHAVE = 'convite-notificacoes';
const ehResposta = (v: unknown): v is Resposta => v === 'aceitou' || v === 'recusou' || v === 'adiou';
const suportado = () => typeof window !== 'undefined' && 'Notification' in window;

/**
 * Convite para avisos no aparelho. Explica a finalidade antes de pedir a permissão e só
 * pede quando a pessoa toca no botão. Nenhum aviso real é enviado na Fase 1.
 */
export function ConviteNotificacoes() {
  const [resposta, setResposta] = useState<Resposta | null>(() => lerPreferencia(CHAVE, ehResposta));
  const [mensagem, setMensagem] = useState<string | null>(null);

  if (!suportado() || (resposta && !mensagem) || Notification.permission !== 'default') {
    return mensagem ? <p className="mb-6 text-apoio text-texto-secundario" role="status">{mensagem}</p> : null;
  }

  const responder = (r: Resposta, texto: string) => {
    salvarPreferencia(CHAVE, r);
    setResposta(r);
    setMensagem(texto);
  };

  const ativar = async () => {
    const permissao = await Notification.requestPermission();
    if (permissao === 'granted') responder('aceitou', 'Avisos ativados neste aparelho.');
    else responder('recusou', 'Tudo bem. O aplicativo funciona normalmente sem avisos.');
  };

  return (
    <Card className="mb-6 flex flex-col gap-4">
      <div className="flex gap-3">
        <BellRing aria-hidden size={28} strokeWidth={1.75} className="shrink-0 text-destaque" />
        <div className="flex flex-col gap-1">
          <h2 className="text-titulo-item font-semibold">Quer receber avisos neste aparelho?</h2>
          <p className="text-apoio text-texto-secundario">Avisamos quando chegar o áudio do dia, um conteúdo novo, um lembrete seu, a próxima etapa de uma jornada ou algo sobre sua assinatura.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Botao tamanho="compacto" onClick={() => void ativar()}>
          Ativar avisos
        </Botao>
        <Botao tamanho="compacto" variante="secundario" onClick={() => responder('adiou', 'Tudo bem. Você pode ativar depois.')}>
          Agora não
        </Botao>
      </div>
    </Card>
  );
}
