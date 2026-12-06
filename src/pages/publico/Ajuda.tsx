import { ChevronRight, CircleHelp } from 'lucide-react';
import { Link } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { ContatoSuporte } from '@/features/ajuda/ContatoSuporte';
import { GRUPOS_AJUDA, TOPICOS_AJUDA } from '@/features/ajuda/topicos';
import { useBaseAjuda } from '@/features/ajuda/useBaseAjuda';

/** A12 Ajuda com o aplicativo (suporte técnico). Diferente de "Preciso de uma Pausa". */
export function Ajuda() {
  const base = useBaseAjuda();
  return (
    <>
      <CabecalhoPagina
        antes={<BotaoVoltar destinoPadrao={base === '/ajuda' ? '/boas-vindas' : '/app/perfil'} />}
        icone={CircleHelp}
        titulo="Ajuda com o aplicativo"
        descricao="Respostas rápidas para dúvidas sobre como usar o 365."
      />
      <div className="flex flex-col gap-8">
        {GRUPOS_AJUDA.map((grupo) => (
          <section key={grupo} aria-labelledby={`grupo-${grupo}`} className="flex flex-col gap-3">
            <h2 id={`grupo-${grupo}`} className="font-titulo text-titulo-secao font-semibold">
              {grupo}
            </h2>
            <ul className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
              {TOPICOS_AJUDA.filter((t) => t.grupo === grupo).map((t) => (
                <li key={t.id}>
                  <Link to={`${base}/${t.id}`} className="flex min-h-14 items-center gap-3 rounded-grande px-5 py-3 foco-visivel hover:bg-card-selecionado">
                    <span className="flex-1 font-semibold">{t.titulo}</span>
                    <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <ContatoSuporte />
        <p className="text-apoio text-texto-secundario">Esta área é para dúvidas sobre o uso do aplicativo. Para momentos de acolhimento, use "Preciso de uma Pausa", na tela Hoje.</p>
      </div>
    </>
  );
}
