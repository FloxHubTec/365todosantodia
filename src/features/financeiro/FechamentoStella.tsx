/**
 * Fechamento da Stella Domus na Distribuição financeira (B40): o que entrou, o que é da FloxHub,
 * as taxas do Asaas, o imposto, a nota fiscal e o que sobra. Informativo: nada é retido nem transferido.
 */
import { Alerta } from '@/components/ui/Alerta';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Tabela } from '@/components/ui/Tabela';
import type { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { obterFechamento } from '@/services/split';
import type { DataCivil } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarMoeda, formatarNumero } from '@/utils/formatacao';
import type { FechamentoVenda } from '@/utils/split';

/** Taxa com o aviso de estimativa enquanto o Asaas não informa o valor real. */
export const textoTaxa = (f: Pick<FechamentoVenda, 'taxaCentavos' | 'taxaEstimada'>) => `${formatarMoeda(f.taxaCentavos)}${f.taxaEstimada ? ' (estimada)' : ''}`;

const nomeDoMes = (mes: string) => {
  const texto = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${mes}-01T12:00:00Z`));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

export function FechamentoStella({ operador, de, ate }: { operador: ReturnType<typeof useOperador>; de: DataCivil; ate: DataCivil }) {
  const consulta = useConsulta(() => obterFechamento(operador, { de, ate }), [operador, de, ate]);
  const f = consulta.dados;
  if (consulta.situacao === 'erro')
    return <EstadoErro tamanho="admin" titulo="Não foi possível carregar o fechamento" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  const comNota = (f?.total.notaFiscalCentavos ?? 0) > 0;
  const cartoes: Array<[string, number | null, string]> = [
    ['Valor das vendas', f?.total.vendaCentavos ?? null, f ? `${formatarNumero(f.total.vendas)} ${f.total.vendas === 1 ? 'venda paga' : 'vendas pagas'}` : ''],
    ['Parte da FloxHub', f?.total.floxhubCentavos ?? null, 'Valor fixo por mês contratado'],
    ['Taxas do Asaas', f?.total.taxaCentavos ?? null, f?.total.taxaEstimada ? 'Parte ainda é estimativa' : 'Valor informado pelo Asaas'],
    ['Imposto', f?.total.impostoCentavos ?? null, f ? `Simples Nacional, ${f.impostoVigenteTexto} hoje` : ''],
    ...(comNota ? [['Nota fiscal', f?.total.notaFiscalCentavos ?? null, 'Custo previsto, uma nota por venda'] as [string, number | null, string]] : []),
    ['Sobra para a Stella Domus', f?.total.sobraCentavos ?? null, 'Depois de todos os descontos desta tela'],
  ];
  return (
    <section aria-labelledby="sec-fechamento" className="mb-8 flex flex-col gap-4">
      <CabecalhoSecao
        variante="admin"
        id="sec-fechamento"
        titulo="Fechamento da Stella Domus"
        descricao="Para consulta: o app não retém o imposto. A Stella Domus recebe o restante da venda e decide como separar esses valores."
      />
      {f && f.impostoVigenteBp === 0 && <Alerta tom="atencao" titulo="A regra financeira vigente está sem percentual de imposto. O ADM Master informa o percentual em Regras de split." />}
      <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
        {cartoes.map(([titulo, valor, periodo]) => (
          <CartaoMetrica key={titulo} titulo={titulo} valor={valor} formatar={formatarMoeda} periodo={periodo} carregando={!f} />
        ))}
      </div>
      <Tabela
        legenda="Fechamento por mês"
        colunas={[
          { chave: 'mes', titulo: 'Mês', cabecalhoLinha: true, render: (m) => nomeDoMes(m.mes) },
          { chave: 'vendas', titulo: 'Vendas', alinhamento: 'direita', render: (m) => formatarNumero(m.vendas) },
          { chave: 'valor', titulo: 'Valor das vendas', alinhamento: 'direita', render: (m) => formatarMoeda(m.vendaCentavos) },
          { chave: 'floxhub', titulo: 'FloxHub', alinhamento: 'direita', render: (m) => formatarMoeda(m.floxhubCentavos) },
          { chave: 'taxas', titulo: 'Taxas do Asaas', alinhamento: 'direita', render: (m) => textoTaxa(m) },
          { chave: 'imposto', titulo: 'Imposto', alinhamento: 'direita', render: (m) => formatarMoeda(m.impostoCentavos) },
          { chave: 'sobra', titulo: 'Sobra para a Stella Domus', alinhamento: 'direita', render: (m) => formatarMoeda(m.sobraCentavos) },
        ]}
        itens={f?.meses ?? []}
        chaveItem={(m) => m.mes}
        carregando={consulta.situacao === 'carregando'}
        vazio={<EstadoVazio titulo="Nenhuma venda paga no período" descricao="Mude o período para ver outros meses." />}
      />
      {f && f.foraDoFechamento > 0 && (
        <p className="text-admin-corpo text-texto-secundario">
          {`${formatarNumero(f.foraDoFechamento)} ${f.foraDoFechamento === 1 ? 'venda paga ficou' : 'vendas pagas ficaram'} fora da soma por reembolso, estorno, contestação ou valor insuficiente.`}
        </p>
      )}
    </section>
  );
}
