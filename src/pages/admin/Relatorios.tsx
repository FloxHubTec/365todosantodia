/**
 * B46 · Relatórios operacionais (PROMPT 09, seções 36 e 37) e financeiros (PROMPT 12, seção 18).
 * Cada relatório usa a mesma base das listas, mostra período, filtros e data de referência, e
 * exporta só as colunas escolhidas. Impressão e PDF passam pela mesma permissão e registro.
 */
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { Tabela } from '@/components/ui/Tabela';
import { FiltrosPainel, nomeDoPlano, ROTULOS_SITUACAO, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { carregarBaseAdministrativa } from '@/services/gestao';
import { exportarRelatorio, gerarRelatorio, registrarImpressao, RELATORIOS, type LinhaRelatorio, type TipoRelatorio } from '@/services/relatorios';
import { mensagemDeErro } from '@/types/erros';
import { formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { descreverPeriodo } from '@/utils/periodos';

const TAMANHO_PAGINA = 25;
const TIPOS = Object.keys(RELATORIOS) as TipoRelatorio[];

function ListaRelatorios({ tipos }: { tipos: TipoRelatorio[] }) {
  return (
    <ul className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
      {tipos.map((t) => (
        <li key={t}>
          <Link to={`/admin/relatorios/${t}`} className="flex h-full min-h-32 flex-col gap-2 rounded-grande border border-borda bg-superficie p-5 foco-visivel transicao-rapida hover:border-destaque">
            <span className="text-admin-subtitulo font-semibold">{RELATORIOS[t].titulo}</span>
            <span className="text-admin-corpo text-texto-secundario">{RELATORIOS[t].descricao}</span>
            <span className="mt-auto flex items-center gap-1 text-admin-rotulo font-semibold text-link">
              Abrir relatório <ArrowRight aria-hidden size={16} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Relatorios() {
  const permitido = usePermissao();
  const disponiveis = TIPOS.filter((t) => !RELATORIOS[t].exige || permitido(RELATORIOS[t].exige));
  const operacionais = disponiveis.filter((t) => RELATORIOS[t].grupo === 'operacional');
  const financeiros = disponiveis.filter((t) => RELATORIOS[t].grupo === 'financeiro');
  const split = disponiveis.filter((t) => RELATORIOS[t].grupo === 'split');
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Relatórios" descricao="Relatórios da base, das assinaturas, do engajamento autorizado, do atendimento e das finanças." />
      <div className="flex flex-col gap-8">
        <section aria-labelledby="operacionais" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="operacionais" titulo="Operacionais" />
          <ListaRelatorios tipos={operacionais} />
        </section>
        {financeiros.length > 0 && (
          <section aria-labelledby="financeiros" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="financeiros" titulo="Financeiros" descricao="Gerenciais, com os mesmos cálculos da central financeira. Não são documentos contábeis nem fiscais." />
            <ListaRelatorios tipos={financeiros} />
          </section>
        )}
        {split.length > 0 && (
          <section aria-labelledby="split" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="split" titulo="Split e carteiras" descricao="Distribuição entre FloxHub e 365, tarifas, recebimentos, extratos e saques. Cada perfil vê só as carteiras do seu escopo." />
            <ListaRelatorios tipos={split} />
          </section>
        )}
      </div>
    </>
  );
}

export function RelatorioDetalhe() {
  const { tipo: bruto = '' } = useParams();
  const tipo = TIPOS.find((t) => t === bruto);
  const operador = useOperador();
  const permitido = usePermissao();
  // Financeiros abrem no ano corrente, como a central financeira; operacionais, nos últimos 30 dias.
  const filtro = useFiltroPainel(tipo && RELATORIOS[tipo].grupo !== 'operacional' ? 'ano' : '30d');
  const consulta = useConsulta(async () => (tipo ? { relatorio: await gerarRelatorio(operador, tipo, filtro), base: await carregarBaseAdministrativa() } : null), [operador, tipo, filtro]);
  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState(false);
  const [erroImpressao, setErroImpressao] = useState<string | null>(null);

  if (!tipo) return <EstadoVazio nivelTitulo={1} titulo="Relatório não encontrado" acao={<BotaoLink to="/admin/relatorios" tamanho="admin">Ver relatórios</BotaoLink>} />;
  const definicao = RELATORIOS[tipo];
  const financeiro = definicao.grupo !== 'operacional';
  const dados = consulta.dados;
  const relatorio = dados?.relatorio;
  const referencia = definicao.tipo === 'posicao' ? `Posição em ${formatarDataHora(relatorio?.geradoEm ?? new Date())}` : descreverPeriodo(filtro.periodo);
  const filtros = financeiro ? '' : [filtro.planoId && `Plano ${nomeDoPlano(dados?.base.planos ?? [], filtro.planoId)}`, filtro.situacao && ROTULOS_SITUACAO[filtro.situacao], filtro.segmentoId && `Segmento ${dados?.base.segmentos.find((s) => s.id === filtro.segmentoId)?.nome ?? ''}`].filter(Boolean).join('; ');
  // Nos financeiros a primeira coluna é a data: o link para a ficha fica no nome.
  const colunaPessoa = financeiro && relatorio?.colunas.some((c) => c.chave === 'nome') ? 'nome' : relatorio?.colunas[0]?.chave;
  // Filtros novos podem reduzir a lista: a página mostrada nunca passa da última.
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil((relatorio?.linhas.length ?? 0) / TAMANHO_PAGINA)));
  const pessoa = (l: LinhaRelatorio, valor: string) => (l.assinanteId && permitido('crm') ? <Link to={`/admin/assinantes/${l.assinanteId}`} className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">{valor}</Link> : valor);

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={definicao.titulo}
        descricao={definicao.descricao}
        antes={
          <BotaoLink to="/admin/relatorios" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Relatórios
          </BotaoLink>
        }
        acoes={
          permitido('relatorios', 'exportar') && relatorio && relatorio.linhas.length > 0 ? (
            <>
              <Botao tamanho="admin" icone={Download} onClick={() => setExportando(true)}>
                Exportar CSV
              </Botao>
              {financeiro && (
                <Botao
                  tamanho="admin"
                  variante="secundario"
                  icone={Printer}
                  onClick={async () => {
                    setErroImpressao(null);
                    try {
                      await registrarImpressao(operador, tipo, relatorio, `${referencia}; filtros: ${filtros || 'nenhum'}`);
                      window.print();
                    } catch (e) {
                      setErroImpressao(mensagemDeErro(e));
                    }
                  }}
                >
                  Imprimir ou salvar em PDF
                </Botao>
              )}
            </>
          ) : undefined
        }
      />
      {financeiro ? <FiltrosPainel comSituacao={false} avisoPosicao={false} padrao="ano" /> : <FiltrosPainel planos={dados?.base.planos} segmentos={dados?.base.segmentos} avisoPosicao={definicao.tipo === 'evento'} />}
      {relatorio?.aviso && (
        <Alerta tom="informacao" titulo={relatorio.aviso} className="mb-4">
          Valores da demonstração, calculados com os parâmetros demonstrativos de tarifas e prazos.
        </Alerta>
      )}
      {erroImpressao && (
        <Alerta tom="erro" titulo="Não foi possível preparar a impressão" urgente className="mb-4">
          {erroImpressao}
        </Alerta>
      )}
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível gerar o relatório" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !relatorio ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <dl className="grid gap-4 rounded-grande border border-borda bg-superficie p-5 tablet:grid-cols-2 notebook:grid-cols-4">
            <div>
              <dt className="text-admin-rotulo text-texto-secundario">Referência</dt>
              <dd className="min-w-0 font-semibold wrap-anywhere">{referencia}</dd>
            </div>
            <div>
              <dt className="text-admin-rotulo text-texto-secundario">Filtros</dt>
              <dd className="min-w-0 font-semibold wrap-anywhere">{filtros || 'Nenhum'}</dd>
            </div>
            <div>
              <dt className="text-admin-rotulo text-texto-secundario">Registros</dt>
              <dd className="min-w-0 font-semibold wrap-anywhere">{formatarNumero(relatorio.linhas.length)}</dd>
            </div>
            {relatorio.indicadores.map((i) => (
              <div key={i.rotulo}>
                <dt className="text-admin-rotulo text-texto-secundario">{i.rotulo}</dt>
                <dd className="min-w-0 font-semibold wrap-anywhere">{i.valor}</dd>
              </div>
            ))}
          </dl>
          <section aria-labelledby="tabela-relatorio" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="tabela-relatorio" titulo="Registros" descricao={`Gerado em ${formatarDataHora(relatorio.geradoEm)}.`} />
            <Tabela
              legenda={definicao.titulo}
              colunas={relatorio.colunas.map((c, i) => ({ chave: c.chave, titulo: c.titulo, alinhamento: c.numero ? ('direita' as const) : undefined, cabecalhoLinha: i === 0, render: (l: LinhaRelatorio) => (c.chave === colunaPessoa ? pessoa(l, l.celulas[c.chave] ?? '') : (l.celulas[c.chave] ?? '')) }))}
              itens={relatorio.linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
              chaveItem={(l) => l.id}
              vazio={<EstadoVazio titulo="Nenhum registro para esse período e filtros" />}
            />
            {relatorio.linhas.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={relatorio.linhas.length} aoMudar={setPagina} />}
          </section>
          <p className="text-admin-legenda text-texto-secundario">Exportação em CSV, com separador ponto e vírgula, que abre direto no Excel em português.{financeiro ? ' Para PDF, use "Imprimir ou salvar em PDF" e escolha salvar como PDF.' : ''}</p>
        </div>
      )}
      {exportando && relatorio && (
        <DialogoExportacao
          aberto
          aoFechar={() => setExportando(false)}
          titulo={`Exportar: ${definicao.titulo}`}
          descricao={`${referencia}. Filtros: ${filtros || 'nenhum'}.`}
          quantidade={relatorio.linhas.length}
          colunas={relatorio.colunas.map((c) => ({ chave: c.chave, titulo: c.titulo, contato: /e-mail|telefone/i.test(c.titulo) }))}
          aoExportar={(colunas) => exportarRelatorio(operador, tipo, relatorio, `${referencia}; filtros: ${filtros || 'nenhum'}`, colunas)}
        />
      )}
    </>
  );
}
