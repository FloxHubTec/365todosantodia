/**
 * Busca global do painel (PROMPT 09, seção 38). Procura só no que o perfil pode ver, agrupa
 * os resultados e nunca procura em diário ou registros pessoais. Busca local, sem serviço externo.
 */
import { Link, useSearchParams } from 'react-router';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { buscarNoPainel, type GrupoBusca } from '@/services/buscaAdmin';
import { mensagemDeErro } from '@/types/erros';

const ORDEM: GrupoBusca[] = ['Assinantes', 'Pedidos de ajuda', 'Planos', 'Pagamentos', 'Áreas do painel'];

export function BuscaPainel() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const termo = parametros.get('q') ?? '';
  const consulta = useConsulta(() => buscarNoPainel(operador, termo), [operador, termo]);
  const resultados = consulta.dados ?? [];

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Busca no painel" descricao="Pessoas, pedidos de ajuda, planos, cobranças e áreas do painel que o seu perfil pode ver." />
      <CampoBusca className="mb-6" tamanho="admin" rotulo="Buscar" placeholder="Nome, e-mail, telefone, número, pedido, plano ou código de cobrança" valorInicial={termo} aoBuscar={(t) => setParametros(t.trim() ? { q: t.trim() } : {}, { replace: true })} />
      {termo.trim().length < 2 ? (
        <EstadoVazio titulo="Digite ao menos 2 letras ou números" />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível buscar" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : consulta.situacao === 'carregando' && !consulta.dados ? (
        <Carregando />
      ) : resultados.length === 0 ? (
        <EstadoVazio titulo={`Nada encontrado para "${termo}"`} descricao="Confira a grafia ou tente parte do nome, do e-mail ou do número." />
      ) : (
        <div className="flex flex-col gap-8" role="status" aria-live="polite">
          <p className="sr-only">{resultados.length} resultados</p>
          {ORDEM.map((grupo) => {
            const itens = resultados.filter((r) => r.grupo === grupo);
            if (itens.length === 0) return null;
            return (
              <section key={grupo} aria-label={grupo} className="flex flex-col gap-2">
                <CabecalhoSecao variante="admin" titulo={`${grupo} (${itens.length})`} />
                <ul className="flex flex-col divide-y divide-borda rounded-grande border border-borda bg-superficie">
                  {itens.map((r) => (
                    <li key={`${r.grupo}-${r.id}`}>
                      <Link to={r.para} className="flex min-h-12 flex-col justify-center px-4 py-2 foco-visivel hover:bg-fundo">
                        <span className="font-semibold text-link underline underline-offset-4">{r.titulo}</span>
                        {r.detalhe && <span className="text-admin-legenda text-texto-secundario">{r.detalhe}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
