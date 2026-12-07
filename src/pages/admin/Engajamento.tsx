/**
 * Engajamento autorizado (PROMPT 09, seção 26). Só uso de conteúdos: nada de diário, humor,
 * gratidão, metas ou anotações. Ausência de uso não é lida como desinteresse nem estado emocional.
 */
import { ArrowLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Tabela } from '@/components/ui/Tabela';
import { buscaDoFiltro, FiltrosPainel, SeloSituacao, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { obterEngajamento } from '@/services/gestao';
import { mensagemDeErro } from '@/types/erros';
import { ATIVIDADES, type TipoAtividade } from '@/utils/engajamento';
import { formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { descreverPeriodo } from '@/utils/periodos';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const TIPOS = Object.keys(ATIVIDADES) as TipoAtividade[];

export function Engajamento() {
  const [parametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const filtro = useFiltroPainel();
  const bruto = parametros.get('tipo');
  const tipo = TIPOS.find((t) => t === bruto) ?? null;
  const verAtivos = bruto === 'ativos';
  const consulta = useConsulta(() => obterEngajamento(operador, filtro, tipo), [operador, filtro, tipo]);
  const dados = consulta.dados;
  const periodo = descreverPeriodo(filtro.periodo);
  const contexto = buscaDoFiltro(filtro);
  const para = (t: string) => `/admin/engajamento?${contexto}&tipo=${t}#detalhe`;
  const nome = (id: string) => {
    const r = dados?.registros.get(id);
    if (!r) return 'Conta removida';
    return permitido('crm') ? <Link to={`/admin/assinantes/${id}?secao=engajamento`} className={link}>{r.assinante.nome}</Link> : r.assinante.nome;
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Engajamento"
        descricao="Uso de conteúdos no período. Disponibilizado não é acessado; iniciado não é concluído."
        antes={
          <BotaoLink to={`/admin?${contexto}`} tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Dashboard
          </BotaoLink>
        }
      />
      <FiltrosPainel planos={dados?.planos} segmentos={dados?.segmentos} avisoPosicao={false} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o engajamento" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
            <CartaoMetrica titulo="Usuários ativos" valor={dados.resumo.usuariosAtivos} unidade="pessoas" periodo={periodo} para={dados.resumo.usuariosAtivos ? para('ativos') : undefined} />
            {TIPOS.map((t) => (
              <CartaoMetrica key={t} titulo={ATIVIDADES[t].titulo} valor={dados.resumo.contagens[t]} unidade={dados.resumo.contagens[t] === 1 ? 'registro' : 'registros'} periodo={periodo} para={dados.resumo.contagens[t] ? para(t) : undefined} />
            ))}
          </div>

          {(tipo || verAtivos) && (
            <section id="detalhe" aria-labelledby="titulo-detalhe" className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" id="titulo-detalhe" titulo={verAtivos ? 'Usuários ativos' : ATIVIDADES[tipo ?? 'acessados'].titulo} descricao={verAtivos ? 'Pessoas com ao menos um conteúdo acessado ou jornada iniciada ou concluída no período.' : ATIVIDADES[tipo ?? 'acessados'].definicao} />
              {verAtivos ? (
                <Tabela
                  legenda="Usuários ativos"
                  colunas={[
                    { chave: 'nome', titulo: 'Pessoa', cabecalhoLinha: true, render: (r) => nome(r.assinante.id) },
                    { chave: 'plano', titulo: 'Plano', render: (r) => r.plano?.nome ?? 'Sem plano' },
                    { chave: 'situacao', titulo: 'Assinatura', render: (r) => <SeloSituacao assinatura={r.assinatura} /> },
                    { chave: 'acesso', titulo: 'Último acesso conhecido', render: (r) => (r.ultimoAcessoEm ? formatarDataHora(r.ultimoAcessoEm) : 'Sem registro') },
                  ]}
                  itens={dados.pessoasAtivas}
                  chaveItem={(r) => r.assinante.id}
                  vazio={<EstadoVazio titulo="Ninguém ativo no período" />}
                />
              ) : (
                <Tabela
                  legenda={ATIVIDADES[tipo ?? 'acessados'].titulo}
                  colunas={[
                    { chave: 'pessoa', titulo: 'Pessoa', cabecalhoLinha: true, render: (a) => nome(a.assinanteId) },
                    { chave: 'item', titulo: 'Conteúdo ou jornada', render: (a) => a.titulo },
                    { chave: 'em', titulo: 'Data', render: (a) => formatarDataHora(a.em) },
                  ]}
                  itens={dados.atividades}
                  chaveItem={(a) => `${a.assinanteId}-${a.itemId}-${a.em}`}
                  vazio={<EstadoVazio titulo="Nenhum registro no período" />}
                />
              )}
            </section>
          )}

          <div className="grid gap-6 notebook:grid-cols-2">
            <section aria-labelledby="mais-consumidos" className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" nivel={3} id="mais-consumidos" titulo="Conteúdos mais acessados" descricao={periodo} />
              <Tabela
                legenda="Conteúdos mais acessados"
                colunas={[
                  { chave: 'titulo', titulo: 'Conteúdo', cabecalhoLinha: true, render: (c) => c.titulo },
                  { chave: 'pessoas', titulo: 'Pessoas', alinhamento: 'direita', render: (c) => formatarNumero(c.pessoas) },
                ]}
                itens={dados.resumo.maisConsumidos}
                chaveItem={(c) => c.id}
                vazio={<EstadoVazio titulo="Nenhum acesso no período" />}
              />
            </section>
            <section aria-labelledby="categorias" className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" nivel={3} id="categorias" titulo="Categorias mais acessadas" descricao={periodo} />
              <Tabela
                legenda="Categorias mais acessadas"
                colunas={[
                  { chave: 'categoria', titulo: 'Categoria', cabecalhoLinha: true, render: (c) => dados.categorias.get(c.categoriaId) ?? 'Sem categoria' },
                  { chave: 'acessos', titulo: 'Acessos', alinhamento: 'direita', render: (c) => formatarNumero(c.acessos) },
                ]}
                itens={dados.resumo.categorias}
                chaveItem={(c) => c.categoriaId}
                vazio={<EstadoVazio titulo="Nenhum acesso no período" />}
              />
            </section>
          </div>

          {permitido('assinantes') && (
            <p className="text-admin-corpo">
              Últimos acessos conhecidos de cada pessoa: <Link to="/admin/assinantes?ordem=acesso&direcao=desc" className={link}>lista ordenada por último acesso</Link>.
            </p>
          )}
          <p className="text-admin-legenda text-texto-secundario">
            Conteúdo disponibilizado é o que chegou à pessoa; acessado, o que ela abriu; iniciado e concluído seguem o progresso registrado. Não há indicadores de evolução espiritual ou emocional, e registros pessoais nunca entram aqui.
          </p>
        </div>
      )}
    </>
  );
}
