import { useEffect } from 'react';
import { useAvisos } from '@/components/feedback/Avisos';
import { useSessao } from '@/contexts/SessaoContext';
import { lembreteNoDia, planner } from '@/services/planner';
import { dataCivil } from '@/utils/formatacao';

const INTERVALO_MS = 30_000;
/** Até 30 minutos de atraso ainda mostra (aplicativo aberto depois do horário). */
const TOLERANCIA_MIN = 30;
const horaRecife = (agora: Date) => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Recife' }).format(agora);
const minutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/**
 * Lembretes pessoais dentro do aplicativo (PROMPT 07, seção 26): enquanto o aplicativo está
 * aberto, mostra um aviso no horário, uma vez por dia. Não envia nada para fora e não promete
 * aviso com o aplicativo fechado (notificações reais em prompt futuro). Guarda só o id do
 * lembrete já mostrado nesta sessão do navegador, nunca o texto.
 */
export function useLembretesNoAplicativo() {
  const { sessao } = useSessao();
  const { mostrar } = useAvisos();
  const assinanteId = sessao?.assinante?.id;

  useEffect(() => {
    if (!assinanteId) return undefined;
    let ativo = true;
    const verificar = async () => {
      const agora = new Date();
      const hoje = dataCivil(agora);
      const atual = minutos(horaRecife(agora));
      let lista;
      try {
        lista = await planner.lembretes.listar(assinanteId);
      } catch {
        return;
      }
      for (const l of lista) {
        const chave = `lembrete-mostrado:${assinanteId}:${l.id}:${hoje}`;
        const diferenca = atual - minutos(l.horario);
        if (!ativo || !lembreteNoDia(l, hoje) || diferenca < 0 || diferenca > TOLERANCIA_MIN || sessionStorage.getItem(chave)) continue;
        sessionStorage.setItem(chave, '1');
        mostrar({ tom: 'informacao', mensagem: `Lembrete: ${l.titulo}` });
      }
    };
    void verificar();
    const id = setInterval(() => void verificar(), INTERVALO_MS);
    return () => {
      ativo = false;
      clearInterval(id);
    };
  }, [assinanteId, mostrar]);
}
