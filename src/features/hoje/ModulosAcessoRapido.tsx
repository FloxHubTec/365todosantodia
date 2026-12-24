import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { ICONE_DIARIO, ICONE_MODULO, ICONE_PLANNER } from '@/features/conteudos/icones';
import { useComConteudo } from '@/features/conteudos/useComConteudo';

/** Nomes oficiais (DESIGN_SYSTEM 17.2) e descrições do PROMPT 05. */
export const MODULOS_HOJE: Array<{ titulo: string; descricao: string; para: string; icone: LucideIcon }> = [
  { titulo: 'Meu minuto com Deus', descricao: 'Rezar e fortalecer minha fé.', para: '/app/espiritualidade', icone: ICONE_MODULO.espiritualidade },
  { titulo: 'Bem estar', descricao: 'Cuidar das minhas emoções.', para: '/app/mente', icone: ICONE_MODULO.mente },
  { titulo: 'Meu Diário', descricao: 'Escrever meus pensamentos.', para: '/app/diario', icone: ICONE_DIARIO },
  { titulo: 'Meu Planner', descricao: 'Organizar minha rotina.', para: '/app/planner', icone: ICONE_PLANNER },
  { titulo: 'Preciso de uma Pausa', descricao: 'Ouvir uma reflexão.', para: '/app/pausa', icone: ICONE_MODULO.pausa },
  { titulo: 'Escola da Vida', descricao: 'Assistir às aulas.', para: '/app/escola', icone: ICONE_MODULO.escola },
];

/** Grade 2 × 3 das referências; uma coluna em telas muito estreitas ou com texto ampliado. */
export function ModulosAcessoRapido() {
  const tem = useComConteudo();
  return (
    <section aria-labelledby="titulo-modulos">
      <h2 id="titulo-modulos" className="sr-only">
        Módulos
      </h2>
      <ul className="grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
        {MODULOS_HOJE.filter((m) => tem.destino(m.para)).map(({ titulo, descricao, para, icone: Icone }) => (
          <li key={para} className="flex">
            <Link
              to={para}
              className="flex min-h-24 w-full flex-col items-start gap-2 rounded-grande border border-borda bg-card p-4 transicao-rapida pressionavel foco-visivel hover:bg-card-selecionado"
            >
              <Icone aria-hidden size={32} strokeWidth={1.5} className="shrink-0 text-destaque" />
              <span className="flex min-w-0 max-w-full flex-col gap-0.5">
                <span className="break-words font-semibold leading-tight">{titulo}</span>
                <span className="text-apoio leading-snug text-texto-secundario">{descricao}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
