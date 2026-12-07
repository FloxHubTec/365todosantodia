import { ListChecks, Mail, MessageCircle, MessageSquarePlus, Phone } from 'lucide-react';
import { BotaoLink } from '@/components/ui/Botao';
import { Card } from '@/components/ui/Card';
import { CANAIS_SUPORTE, type CanalSuporte } from '@/config/suporte';
import { useBaseAjuda } from './useBaseAjuda';

const ICONES: Record<CanalSuporte['tipo'], typeof Mail> = { whatsapp: MessageCircle, email: Mail, telefone: Phone };

/**
 * Contato com o suporte técnico. Dentro do aplicativo, a pessoa abre e acompanha pedidos de
 * ajuda (PROMPT 09, seção 31). Fora dele, mostra só canais oficiais configurados.
 */
export function ContatoSuporte() {
  const noApp = useBaseAjuda() === '/app/ajuda';
  return (
    <Card>
      <h2 className="text-titulo-item font-semibold">Falar com o suporte</h2>
      {noApp && (
        <>
          <p className="mt-2 text-texto-secundario">Conte o que aconteceu e acompanhe a resposta da equipe aqui no aplicativo.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <BotaoLink to="/app/ajuda/pedido" icone={MessageSquarePlus}>
              Pedir ajuda
            </BotaoLink>
            <BotaoLink to="/app/ajuda/pedidos" variante="secundario" icone={ListChecks}>
              Meus pedidos de ajuda
            </BotaoLink>
          </div>
        </>
      )}
      {CANAIS_SUPORTE.length === 0 ? (
        !noApp && <p className="mt-2 text-texto-secundario">Os canais de atendimento ainda estão sendo definidos e aparecerão aqui.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {CANAIS_SUPORTE.map((c) => {
            const Icone = ICONES[c.tipo];
            return (
              <li key={c.endereco}>
                <a href={c.endereco} className="inline-flex items-center gap-2 font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno toque-minimo">
                  <Icone aria-hidden size={20} /> {c.rotulo}
                </a>
                {c.horario && <p className="text-apoio text-texto-secundario">{c.horario}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
