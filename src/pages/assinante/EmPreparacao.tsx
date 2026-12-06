import type { LucideIcon } from 'lucide-react';
import { BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { EstadoVazio } from '@/components/ui/Estados';

/** Módulos ainda não liberados (Planner no PROMPT 07, Escola da Vida no 06): nunca parecem prontos. */
export function EmPreparacao({ titulo, descricao, icone, promessa }: { titulo: string; descricao: string; icone: LucideIcon; promessa: string }) {
  return (
    <>
      <CabecalhoPagina titulo={titulo} descricao={descricao} />
      <EstadoVazio
        icone={icone}
        titulo="Este espaço está em preparação"
        descricao={promessa}
        acao={
          <BotaoLink to="/app/hoje" variante="secundario">
            Voltar para Hoje
          </BotaoLink>
        }
      />
    </>
  );
}
