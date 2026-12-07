/**
 * B08 · CRM (etiquetas) e Segmentos (PROMPT 09, seção 16). Etiquetas manuais e automáticas,
 * segmentos dinâmicos e estáticos. Nada classifica a pessoa por estado emocional, saúde ou
 * conteúdo íntimo: as regras usam só dados de conta, assinatura, acesso e atendimento.
 */
import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Dialogo, DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { descreverCriterios, PainelFiltrosCRM } from '@/features/administracao/FiltrosCRM';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { excluirSegmento, obterRelacionamento, salvarEtiqueta, salvarSegmento } from '@/services/gestao';
import type { CriteriosCRM, Etiqueta, Plano, Segmento } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarData, formatarNumero } from '@/utils/formatacao';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const quantidade = (n: number, para: string) =>
  n > 0 ? (
    <Link to={para} className={link} aria-label={`${formatarNumero(n)} ${n === 1 ? 'pessoa' : 'pessoas'}. Ver lista`}>
      {formatarNumero(n)}
    </Link>
  ) : (
    '0'
  );

export function Crm() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterRelacionamento(operador), [operador]);
  const [editando, setEditando] = useState<Etiqueta | null>(null);
  const dados = consulta.dados;

  const salvar = async (e: Etiqueta) => {
    await salvarEtiqueta(operador, e);
    mostrar({ tom: 'sucesso', mensagem: e.ativa ? `Etiqueta "${e.nome}" salva.` : `Etiqueta "${e.nome}" desativada.` });
    consulta.recarregar();
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="CRM"
        descricao="Etiquetas que organizam o relacionamento com a base. Cada número abre as pessoas que o formam."
        acoes={
          permitido('segmentos', 'editar') && operador ? (
            <Botao tamanho="admin" icone={Plus} onClick={() => setEditando({ id: crypto.randomUUID(), nome: '', descricao: '', ativa: true, criadaEm: new Date().toISOString(), criadaPor: operador.autor })}>
              Nova etiqueta
            </Botao>
          ) : undefined
        }
      />
      <Alerta tom="informacao" titulo="O que nunca vira etiqueta" className="mb-6">
        Estado emocional, saúde, conteúdo do diário, reflexões, condições médicas ou vulnerabilidades pessoais. Etiquetas servem à operação, não à persuasão.
      </Alerta>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o CRM" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="crm-manuais" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="crm-manuais" titulo="Etiquetas da equipe" descricao="Aplicadas e retiradas pela equipe na ficha de cada pessoa." />
            <Tabela
              legenda="Etiquetas da equipe"
              colunas={[
                { chave: 'nome', titulo: 'Etiqueta', cabecalhoLinha: true, render: (l) => l.etiqueta.nome },
                { chave: 'descricao', titulo: 'Uso', render: (l) => l.etiqueta.descricao || 'Sem descrição' },
                { chave: 'situacao', titulo: 'Situação', render: (l) => <SeloStatus tom={l.etiqueta.ativa ? 'sucesso' : 'neutro'} tamanho="admin">{l.etiqueta.ativa ? 'Ativa' : 'Desativada'}</SeloStatus> },
                { chave: 'pessoas', titulo: 'Pessoas', alinhamento: 'direita', render: (l) => quantidade(l.quantidade, `/admin/assinantes?etiquetaId=${l.etiqueta.id}`) },
                {
                  chave: 'acoes',
                  titulo: 'Ações',
                  render: (l) =>
                    permitido('segmentos', 'editar') ? (
                      <span className="flex flex-wrap gap-2">
                        <Botao tamanho="adminPequeno" variante="secundario" icone={Pencil} onClick={() => setEditando(l.etiqueta)}>
                          Editar
                        </Botao>
                        <Botao tamanho="adminPequeno" variante="terciario" onClick={() => void salvar({ ...l.etiqueta, ativa: !l.etiqueta.ativa }).catch((e: unknown) => mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) }))}>
                          {l.etiqueta.ativa ? 'Desativar' : 'Reativar'}
                        </Botao>
                      </span>
                    ) : (
                      'Somente leitura'
                    ),
                },
              ]}
              itens={dados.etiquetas}
              chaveItem={(l) => l.etiqueta.id}
              vazio={<EstadoVazio titulo="Nenhuma etiqueta criada" />}
            />
          </section>
          <section aria-labelledby="crm-automaticas" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="crm-automaticas" titulo="Etiquetas automáticas" descricao="Calculadas a cada consulta a partir de regras fixas. Não podem ser aplicadas à mão." />
            <Tabela
              legenda="Etiquetas automáticas"
              colunas={[
                { chave: 'nome', titulo: 'Etiqueta', cabecalhoLinha: true, render: (c) => c.nome },
                { chave: 'regra', titulo: 'Regra', render: (c) => c.regra },
                { chave: 'pessoas', titulo: 'Pessoas', alinhamento: 'direita', render: (c) => quantidade(c.quantidade, `/admin/assinantes?etiquetaId=${encodeURIComponent(c.id)}`) },
              ]}
              itens={dados.calculadas}
              chaveItem={(c) => c.id}
              vazio={null}
            />
          </section>
          {permitido('segmentos') && (
            <p className="text-admin-corpo">
              Para agrupar pessoas por critérios, use os <Link to="/admin/segmentos" className={link}>segmentos</Link>.
            </p>
          )}
        </div>
      )}
      {editando && <DialogoEtiqueta etiqueta={editando} aoFechar={() => setEditando(null)} aoSalvar={salvar} />}
    </>
  );
}

function DialogoEtiqueta({ etiqueta, aoFechar, aoSalvar }: { etiqueta: Etiqueta; aoFechar: () => void; aoSalvar: (e: Etiqueta) => Promise<void> }) {
  const [nome, setNome] = useState(etiqueta.nome);
  const [descricao, setDescricao] = useState(etiqueta.descricao);
  const [erro, setErro] = useState<string | null>(null);
  const invalido = nome.trim().length < 2;
  const salvar = async () => {
    try {
      await aoSalvar({ ...etiqueta, nome: nome.trim(), descricao: descricao.trim() });
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={etiqueta.nome ? 'Editar etiqueta' : 'Nova etiqueta'}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} disabled={invalido}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo tamanho="admin" rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} obrigatorio ajuda="Descreva uma situação operacional, como Contato por e-mail." />
        <AreaTexto tamanho="admin" rotulo="Quando usar (opcional)" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={200} rows={2} />
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

export function Segmentos() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterRelacionamento(operador), [operador]);
  const [editando, setEditando] = useState<{ segmento: Segmento; novo: boolean } | null>(null);
  const [excluindo, setExcluindo] = useState<Segmento | null>(null);
  const dados = consulta.dados;
  const ctx = { planos: dados?.planos ?? [], segmentos: [], etiquetas: dados?.etiquetasAtivas ?? [] };

  const excluir = async () => {
    if (!excluindo) return;
    try {
      await excluirSegmento(operador, excluindo.id, excluindo.nome);
      mostrar({ tom: 'sucesso', mensagem: `Segmento "${excluindo.nome}" excluído.` });
      consulta.recarregar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
    setExcluindo(null);
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Segmentos"
        descricao="Grupos de pessoas para acompanhar e, nos próximos módulos, comunicar. Dinâmicos se recalculam; estáticos são listas fixas."
        acoes={
          permitido('segmentos', 'criar') && operador ? (
            <Botao tamanho="admin" icone={Plus} onClick={() => { const agora = new Date().toISOString(); setEditando({ novo: true, segmento: { id: crypto.randomUUID(), nome: '', descricao: '', tipo: 'dinamico', criterios: {}, membros: [], criadoEm: agora, criadoPor: operador.autor, atualizadoEm: agora } }); }}>
              Novo segmento
            </Botao>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os segmentos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <>
          <Tabela
            legenda="Segmentos"
            colunas={[
              { chave: 'nome', titulo: 'Segmento', cabecalhoLinha: true, render: (l) => <span className="flex flex-col"><span className="font-semibold">{l.segmento.nome}</span><span className="text-admin-legenda text-texto-secundario">{l.segmento.descricao}</span></span> },
              { chave: 'tipo', titulo: 'Tipo', render: (l) => (l.segmento.tipo === 'dinamico' ? 'Dinâmico' : 'Estático') },
              { chave: 'criterios', titulo: 'Quem entra', render: (l) => (l.segmento.tipo === 'estatico' ? `Lista fixa de ${formatarNumero(l.segmento.membros.length)} pessoas` : descreverCriterios(l.segmento.criterios, ctx).map((c) => c.texto).join('; ') || 'Toda a base') },
              { chave: 'pessoas', titulo: 'Pessoas hoje', alinhamento: 'direita', render: (l) => quantidade(l.quantidade, `/admin/assinantes?segmentoId=${l.segmento.id}`) },
              { chave: 'atualizado', titulo: 'Atualizado', render: (l) => `${formatarData(l.segmento.atualizadoEm)} por ${l.segmento.criadoPor.nome}` },
              {
                chave: 'acoes',
                titulo: 'Ações',
                render: (l) => (
                  <span className="flex flex-wrap gap-2">
                    {permitido('segmentos', 'editar') && (
                      <Botao tamanho="adminPequeno" variante="secundario" icone={Pencil} onClick={() => setEditando({ segmento: l.segmento, novo: false })}>
                        Editar
                      </Botao>
                    )}
                    {permitido('segmentos', 'excluir') && (
                      <Botao tamanho="adminPequeno" variante="terciario" icone={Trash2} onClick={() => setExcluindo(l.segmento)}>
                        Excluir
                      </Botao>
                    )}
                    {!permitido('segmentos', 'editar') && !permitido('segmentos', 'excluir') && 'Somente leitura'}
                  </span>
                ),
              },
            ]}
            itens={dados.segmentos}
            chaveItem={(l) => l.segmento.id}
            vazio={<EstadoVazio titulo="Nenhum segmento criado" descricao="Crie aqui ou a partir dos filtros em Todos os assinantes." acao={<BotaoLink to="/admin/assinantes" tamanho="admin" variante="secundario">Abrir a lista</BotaoLink>} />}
          />
          <p className="mt-3 text-admin-legenda text-texto-secundario">Segmentos não usam diário, humor nem registros pessoais. O envio de comunicações chega com o módulo de relacionamento.</p>
        </>
      )}
      {editando && dados && (
        <DialogoSegmento
          {...editando}
          ctx={ctx}
          aoFechar={() => setEditando(null)}
          aoSalvar={async (s) => {
            await salvarSegmento(operador, s, editando.novo);
            mostrar({ tom: 'sucesso', mensagem: `Segmento "${s.nome}" salvo.` });
            consulta.recarregar();
          }}
        />
      )}
      <DialogoConfirmacao
        aberto={!!excluindo}
        aoFechar={() => setExcluindo(null)}
        aoConfirmar={() => void excluir()}
        titulo="Excluir segmento?"
        mensagem={`"${excluindo?.nome ?? ''}" deixa de existir. As pessoas não são afetadas e a exclusão fica registrada.`}
        textoConfirmar="Excluir segmento"
        textoCancelar="Manter"
        critico
        tamanho="admin"
      />
    </>
  );
}

function DialogoSegmento({ segmento, novo, ctx, aoFechar, aoSalvar }: { segmento: Segmento; novo: boolean; ctx: { planos: Plano[]; segmentos: Segmento[]; etiquetas: Etiqueta[] }; aoFechar: () => void; aoSalvar: (s: Segmento) => Promise<void> }) {
  const [nome, setNome] = useState(segmento.nome);
  const [descricao, setDescricao] = useState(segmento.descricao);
  const [criterios, setCriterios] = useState<CriteriosCRM>(segmento.criterios);
  const [erro, setErro] = useState<string | null>(null);
  const invalido = nome.trim().length < 3;
  const salvar = async () => {
    try {
      await aoSalvar({ ...segmento, nome: nome.trim(), descricao: descricao.trim(), criterios: segmento.tipo === 'dinamico' ? criterios : {}, atualizadoEm: new Date().toISOString() });
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={novo ? 'Novo segmento dinâmico' : 'Editar segmento'}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} disabled={invalido}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo tamanho="admin" rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} obrigatorio />
        <AreaTexto tamanho="admin" rotulo="Para que serve (opcional)" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={200} rows={2} />
        {segmento.tipo === 'dinamico' ? (
          <>
            <PainelFiltrosCRM criterios={criterios} aoMudar={setCriterios} {...ctx} semSegmento />
            <p className="text-admin-legenda text-texto-secundario">{descreverCriterios(criterios, ctx).map((c) => c.texto).join('; ') || 'Sem critérios: toda a base.'}</p>
          </>
        ) : (
          <p className="text-admin-corpo">Lista fixa com {formatarNumero(segmento.membros.length)} pessoas. Para mudar quem está nela, crie outro segmento a partir da lista de assinantes.</p>
        )}
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
