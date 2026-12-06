import { LifeBuoy } from 'lucide-react';
import { Link } from 'react-router';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AvisoCuidado } from '@/features/conteudos/AvisoCuidado';
import { GradeCategorias } from '@/features/conteudos/GradeCategorias';
import { FavoritosDoModulo, HistoricoDoModulo } from '@/features/conteudos/SecoesPessoais';

/** A48. Acolhimento por tema. Diferente de "Ajuda com o aplicativo", que é suporte técnico. */
export function Pausa() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <CabecalhoPagina titulo="Preciso de uma Pausa" descricao="Ouvir uma reflexão." />
        <AvisoCuidado />
      </div>
      <section aria-labelledby="titulo-precisa">
        <CabecalhoSecao id="titulo-precisa" titulo="O que você precisa ouvir hoje?" />
        <GradeCategorias modulo="pausa" base="/app/pausa" colunas={1} />
      </section>
      <FavoritosDoModulo modulo="pausa" />
      <HistoricoDoModulo modulo="pausa" />
      <p className="flex items-start gap-2 text-apoio text-texto-secundario">
        <LifeBuoy aria-hidden size={18} className="mt-0.5 shrink-0 text-destaque" />
        <span>
          Está com dificuldade para usar o aplicativo?{' '}
          <Link to="/app/ajuda" className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
            Ajuda com o aplicativo
          </Link>
        </span>
      </p>
    </div>
  );
}
