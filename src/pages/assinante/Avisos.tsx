import { Bell } from 'lucide-react';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { ListaNotificacoes } from '@/features/notificacoes/ListaNotificacoes';

/** A17. Central de avisos: lidos e não lidos, do mais recente para o mais antigo. */
export function Avisos() {
  return (
    <>
      <CabecalhoPagina titulo="Avisos" icone={Bell} descricao="Novidades do aplicativo, lembretes e informações da sua assinatura." antes={<BotaoVoltar destinoPadrao="/app/hoje" />} />
      <ListaNotificacoes />
    </>
  );
}
