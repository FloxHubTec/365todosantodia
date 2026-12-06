import { useSearchParams } from 'react-router';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Seletor } from '@/components/ui/Campo';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela, type ColunaTabela } from '@/components/ui/Tabela';
import { SITUACAO_ASSINATURA } from '@/features/assinaturas/situacao';
import { useConsulta } from '@/hooks/useConsulta';
import { listarAssinantes, type AssinanteResumo } from '@/services/assinantes';
import type { SituacaoAssinatura } from '@/types';
import { formatarData } from '@/utils/formatacao';

const TAMANHO_PAGINA = 10;
const OPCOES_SITUACAO = Object.entries(SITUACAO_ASSINATURA).map(([valor, { texto }]) => ({ valor, texto }));
const ehSituacao = (v: string | null): v is SituacaoAssinatura => v !== null && v in SITUACAO_ASSINATURA;

const COLUNAS: ColunaTabela<AssinanteResumo>[] = [
  { chave: 'nome', titulo: 'Nome', cabecalhoLinha: true, render: (r) => r.assinante.nome },
  { chave: 'numero', titulo: 'Número', render: (r) => <span className="numeros-tabulares">{r.assinante.numeroPublico}</span> },
  { chave: 'plano', titulo: 'Plano', render: (r) => r.plano?.nome ?? 'Sem plano' },
  {
    chave: 'situacao',
    titulo: 'Situação',
    render: (r) => {
      if (!r.assinatura) return <SeloStatus tom="neutro">Sem assinatura</SeloStatus>;
      const s = SITUACAO_ASSINATURA[r.assinatura.situacao];
      return <SeloStatus tom={s.tom}>{s.texto}</SeloStatus>;
    },
  },
  { chave: 'vencimento', titulo: 'Válida até', alinhamento: 'direita', render: (r) => (r.assinatura ? formatarData(r.assinatura.vencimento) : 'Não se aplica') },
];

/** B05 (visualização da fundação). Filtros ficam na URL para permitir voltar e compartilhar. */
export function Assinantes() {
  const [parametros, setParametros] = useSearchParams();
  const busca = parametros.get('busca') ?? '';
  const situacaoBruta = parametros.get('situacao');
  const situacao = ehSituacao(situacaoBruta) ? situacaoBruta : undefined;
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);

  const consulta = useConsulta(
    () => listarAssinantes({ busca, situacao }, { pagina, tamanho: TAMANHO_PAGINA }),
    [busca, situacao, pagina],
  );

  const alterar = (mudancas: Record<string, string | undefined>) => {
    const novos = new URLSearchParams(parametros);
    for (const [chave, valor] of Object.entries(mudancas)) {
      if (valor) novos.set(chave, valor);
      else novos.delete(chave);
    }
    if (!('pagina' in mudancas)) novos.delete('pagina');
    setParametros(novos, { replace: true });
  };

  const temFiltro = Boolean(busca || situacao);

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Assinantes" descricao="Consulte quem assina o 365 e a situação de cada assinatura." />
      <div className="mb-6 flex flex-col gap-4 tablet:flex-row tablet:items-end">
        <CampoBusca className="tablet:flex-1" tamanho="admin" rotulo="Buscar assinante" placeholder="Nome, número ou e-mail" valorInicial={busca} aoBuscar={(termo) => alterar({ busca: termo.trim() || undefined })} />
        <Seletor
          tamanho="admin"
          rotulo="Situação"
          opcoes={OPCOES_SITUACAO}
          opcaoVazia="Todas"
          value={situacao ?? ''}
          onChange={(e) => alterar({ situacao: e.target.value || undefined })}
        />
      </div>

      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os assinantes" aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <Tabela
            legenda="Lista de assinantes"
            colunas={COLUNAS}
            itens={consulta.dados?.itens ?? []}
            chaveItem={(r) => r.assinante.id}
            carregando={consulta.situacao === 'carregando'}
            vazio={
              <EstadoVazio
                titulo={temFiltro ? 'Nenhum assinante encontrado' : 'Ainda não há assinantes'}
                descricao={temFiltro ? 'Revise a busca ou escolha outra situação.' : undefined}
              />
            }
          />
          {consulta.dados && consulta.dados.total > 0 && (
            <div className="mt-4">
              <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={consulta.dados.total} aoMudar={(p) => alterar({ pagina: p > 1 ? String(p) : undefined })} />
            </div>
          )}
        </>
      )}
    </>
  );
}
