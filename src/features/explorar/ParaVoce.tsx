import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { CardConteudo } from '@/features/conteudos/CardConteudo';
import { useAutores } from '@/features/conteudos/useAcervo';
import { useConsulta } from '@/hooks/useConsulta';
import { recomendarParaVoce } from '@/services/conteudos';

/**
 * Sugestões pelo que a pessoa salvou ou acompanhou (PROMPT 11, seção 11). Cada uma diz o motivo.
 * Sem sinais, a seção não aparece: nada é inventado.
 */
export function ParaVoce() {
  const { favoritos, progresso, carregado } = useBibliotecaPessoal();
  const { planoAcesso } = useSessao();
  const autores = useAutores();
  const lista = [...progresso.values()];
  const chave = `${planoAcesso}|${favoritos.join(',')}|${lista.map((p) => `${p.conteudoId}:${p.concluidoEm ? 1 : 0}`).join(',')}`;
  const consulta = useConsulta(async () => (carregado ? recomendarParaVoce({ planoId: planoAcesso, favoritos, progresso: lista }) : []), [chave, carregado]);
  const itens = consulta.dados ?? [];
  if (itens.length === 0) return null;
  return (
    <section aria-labelledby="titulo-para-voce">
      <CabecalhoSecao id="titulo-para-voce" titulo="A partir do que você salvou e ouviu" descricao="Escolhidos pelos temas dos seus favoritos e do que você começou. Seu diário e seus registros pessoais não entram nesta escolha." />
      <ul className="flex flex-col gap-4">
        {itens.map(({ conteudo: c, motivo }) => (
          <li key={c.id}>
            <CardConteudo conteudo={c} autor={autores.get(c.autorId)} modulo="explorar" nota={motivo} />
          </li>
        ))}
      </ul>
    </section>
  );
}
