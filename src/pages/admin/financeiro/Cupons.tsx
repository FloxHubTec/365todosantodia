/**
 * Cupons (PROMPT 12, seção 17). Estrutura para quando houver campanha aprovada: nenhum cupom vale
 * no checkout da Fase 1. Ativar exige que o valor final cubra a regra financeira em cada plano.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao, GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { provedorDados } from '@/config/ambiente';
import { ROTULO_STATUS_CUPOM, TOM_STATUS_CUPOM } from '@/config/financeiro';
import { useOperador } from '@/features/administracao/comum';
import { centavosDoTexto, NavegacaoFinanceira, Selo, textoDeCentavos, VoltarCentral } from '@/features/financeiro/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { alterarStatusCupom, cupomEmBranco, listarCupons, salvarCupom, simularCupom } from '@/services/financeiro';
import type { Cupom, Plano, StatusCupom } from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { dataCivil, formatarDataHora, formatarMoeda } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';

const descricaoDesconto = (c: Pick<Cupom, 'tipo' | 'valor'>) => (c.tipo === 'percentual' ? `${(c.valor / 100).toLocaleString('pt-BR')}%` : formatarMoeda(c.valor));

const ACOES: Record<StatusCupom, Array<{ para: StatusCupom; texto: string }>> = {
  rascunho: [
    { para: 'ativo', texto: 'Ativar' },
    { para: 'encerrado', texto: 'Encerrar' },
  ],
  ativo: [
    { para: 'pausado', texto: 'Pausar' },
    { para: 'encerrado', texto: 'Encerrar' },
  ],
  pausado: [
    { para: 'ativo', texto: 'Reativar' },
    { para: 'encerrado', texto: 'Encerrar' },
  ],
  encerrado: [],
};

function Simulacao({ cupom, planos }: { cupom: Pick<Cupom, 'tipo' | 'valor'>; planos: Plano[] }) {
  return (
    <Tabela
      legenda="Simulação por plano"
      colunas={[
        { chave: 'plano', titulo: 'Plano', cabecalhoLinha: true, render: (a) => a.planoNome },
        { chave: 'preco', titulo: 'Preço', alinhamento: 'direita', render: (a) => formatarMoeda(a.precoCentavos) },
        { chave: 'desconto', titulo: 'Desconto', alinhamento: 'direita', render: (a) => formatarMoeda(a.descontoCentavos) },
        { chave: 'final', titulo: 'Valor final', alinhamento: 'direita', render: (a) => formatarMoeda(a.finalCentavos) },
        { chave: 'floxhub', titulo: 'FloxHub', alinhamento: 'direita', render: (a) => (a.compativel ? formatarMoeda(a.distribuicao.floxhubCentavos) : 'Não cobre') },
        { chave: 'casa', titulo: '365', alinhamento: 'direita', render: (a) => (a.compativel ? formatarMoeda(a.distribuicao.casa365Centavos) : 'Não cobre') },
        { chave: 'compativel', titulo: 'Regra financeira', render: (a) => <Selo tom={a.compativel ? 'sucesso' : 'erro'}>{a.compativel ? 'Compatível' : 'Incompatível'}</Selo> },
      ]}
      itens={simularCupom(cupom, planos)}
      chaveItem={(a) => a.planoId}
      vazio={<EstadoVazio titulo="Escolha ao menos um plano para simular" />}
    />
  );
}

export function CuponsAdmin() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => listarCupons(operador), [operador]);
  const [editando, setEditando] = useState<Cupom | null>(null);
  const [erroStatus, setErroStatus] = useState<string | null>(null);
  const d = consulta.dados;

  const mudarStatus = async (c: Cupom, para: StatusCupom) => {
    setErroStatus(null);
    try {
      await alterarStatusCupom(operador, c.id, para);
      mostrar({ tom: 'sucesso', mensagem: `Cupom ${c.codigo}: ${ROTULO_STATUS_CUPOM[para].toLowerCase()}.` });
      consulta.recarregar();
    } catch (e) {
      setErroStatus(`${c.codigo}: ${mensagemDeErro(e)}`);
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Cupons"
        descricao="Estrutura de cupons com vigência, planos, limites e versão. Ativar exige que o valor final cubra a regra financeira em cada plano."
        antes={<VoltarCentral />}
        acoes={
          permitido('cupons', 'criar') ? (
            <Botao tamanho="admin" icone={Plus} onClick={() => setEditando(cupomEmBranco(dataCivil()))}>
              Novo cupom
            </Botao>
          ) : undefined
        }
      />
      <NavegacaoFinanceira />
      {provedorDados === 'mock' && (
        <Alerta tom="informacao" titulo="Cupons de demonstração" className="mb-5">
          Os cupons abaixo são exemplos de estrutura, sem desconto comercial definitivo.
        </Alerta>
      )}
      {erroStatus && (
        <Alerta tom="erro" titulo="Não foi possível mudar a situação" urgente className="mb-4">
          {erroStatus}
        </Alerta>
      )}
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os cupons" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <Tabela
          legenda="Cupons"
          colunas={[
            { chave: 'codigo', titulo: 'Código', cabecalhoLinha: true, render: (l) => l.cupom.codigo },
            { chave: 'descricao', titulo: 'Descrição', render: (l) => l.cupom.descricao },
            { chave: 'desconto', titulo: 'Desconto', render: (l) => `${descricaoDesconto(l.cupom)}${l.cupom.automaticoPix ? ', automático no PIX' : ''}` },
            { chave: 'vigencia', titulo: 'Vigência', render: (l) => `${formatarDataCivil(l.cupom.vigenciaInicio)} a ${formatarDataCivil(l.cupom.vigenciaFim)}` },
            { chave: 'planos', titulo: 'Planos e regra', render: (l) => (l.avaliacoes.length ? l.avaliacoes.map((a) => `${a.planoNome}: ${a.compativel ? 'compatível' : 'incompatível'}`).join('; ') : 'Nenhum plano') },
            { chave: 'limites', titulo: 'Limites', render: (l) => `${l.cupom.limiteUsos === null ? 'Sem limite total' : `${l.cupom.limiteUsos} usos`}; ${l.cupom.limitePorPessoa} por pessoa. Usados: ${l.usos}` },
            { chave: 'situacao', titulo: 'Situação', render: (l) => <Selo tom={TOM_STATUS_CUPOM[l.cupom.status]}>{ROTULO_STATUS_CUPOM[l.cupom.status]}</Selo> },
            { chave: 'versao', titulo: 'Versão', render: (l) => `${l.cupom.versao}, ${formatarDataHora(l.cupom.atualizadoEm)} por ${l.cupom.atualizadoPor}` },
            {
              chave: 'acoes',
              titulo: 'Ações',
              render: (l) => (
                <span className="flex flex-wrap gap-2">
                  {(l.cupom.status === 'rascunho' || l.cupom.status === 'pausado') && permitido('cupons', 'editar') && (
                    <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setEditando(l.cupom)}>
                      Editar
                    </Botao>
                  )}
                  {permitido('cupons', 'gerenciar') &&
                    ACOES[l.cupom.status].map((a) => (
                      <Botao key={a.para} tamanho="adminPequeno" variante={a.para === 'encerrado' ? 'critico' : 'secundario'} onClick={() => void mudarStatus(l.cupom, a.para)}>
                        {a.texto}
                      </Botao>
                    ))}
                </span>
              ),
            },
          ]}
          itens={d.cupons}
          chaveItem={(l) => l.cupom.id}
          vazio={<EstadoVazio titulo="Nenhum cupom cadastrado" />}
        />
      )}
      {editando && d && (
        <EditorCupom
          inicial={editando}
          planos={d.planos}
          aoFechar={() => setEditando(null)}
          aoSalvar={async (c) => {
            await salvarCupom(operador, c);
            mostrar({ tom: 'sucesso', mensagem: `Cupom ${c.codigo.toUpperCase()} salvo. A situação dele não mudou.` });
            consulta.recarregar();
          }}
        />
      )}
    </>
  );
}

function EditorCupom({ inicial, planos, aoFechar, aoSalvar }: { inicial: Cupom; planos: Plano[]; aoFechar: () => void; aoSalvar: (c: Cupom) => Promise<void> }) {
  const [c, setC] = useState<Cupom>(inicial);
  const [valorTexto, setValorTexto] = useState(inicial.tipo === 'percentual' ? String(inicial.valor / 100).replace('.', ',') : textoDeCentavos(inicial.valor));
  const [limiteTexto, setLimiteTexto] = useState(inicial.limiteUsos === null ? '' : String(inicial.limiteUsos));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const centavos = centavosDoTexto(valorTexto);
  // "10" vira 1000: pontos-base no percentual (10%) e centavos no valor fixo (R$ 10,00).
  const valor = centavos ?? 0;
  const atual: Cupom = { ...c, valor, limiteUsos: limiteTexto.trim() ? Number(limiteTexto) : null };
  const escolhidos = planos.filter((p) => atual.planosElegiveis.includes(p.id));

  const salvar = async () => {
    setEnviando(true);
    setErros({});
    setErroGeral(null);
    try {
      await aoSalvar(atual);
      aoFechar();
    } catch (e) {
      if (e instanceof ErroEditorial && e.faltas.length) setErros(Object.fromEntries(e.faltas.map((f) => [f.campo, f.texto])));
      setErroGeral(mensagemDeErro(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={inicial.versao ? `Editar cupom ${inicial.codigo}` : 'Novo cupom'}
      descricao="Salvar cria uma nova versão. O cupom continua em rascunho ou pausado até alguém com permissão ativá-lo."
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={enviando}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo tamanho="admin" rotulo="Código" value={c.codigo} onChange={(e) => setC({ ...c, codigo: e.target.value.toUpperCase() })} maxLength={20} obrigatorio ajuda="De 4 a 20 letras maiúsculas ou números, sem espaço." erro={erros.codigo} />
        <AreaTexto tamanho="admin" rotulo="Descrição" value={c.descricao} onChange={(e) => setC({ ...c, descricao: e.target.value })} rows={2} maxLength={200} obrigatorio erro={erros.descricao} />
        <GrupoOpcoes
          legenda="Tipo de desconto"
          nome="tipo-cupom"
          tamanho="admin"
          valor={c.tipo}
          aoMudar={(v) => setC({ ...c, tipo: v as Cupom['tipo'] })}
          opcoes={[
            { valor: 'percentual', texto: 'Percentual sobre o preço' },
            { valor: 'valor', texto: 'Valor fixo em reais' },
          ]}
        />
        <Campo tamanho="admin" rotulo={c.tipo === 'percentual' ? 'Percentual (%)' : 'Valor (R$)'} inputMode="decimal" value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} obrigatorio erro={erros.valor ?? (centavos === null && valorTexto ? 'Use só números, por exemplo 10 ou 12,50.' : undefined)} />
        <div className="grid gap-3 tablet:grid-cols-2">
          <Campo tamanho="admin" type="date" rotulo="Início da vigência" value={c.vigenciaInicio} onChange={(e) => setC({ ...c, vigenciaInicio: e.target.value })} obrigatorio erro={erros.vigencia} />
          <Campo tamanho="admin" type="date" rotulo="Fim da vigência" value={c.vigenciaFim} min={c.vigenciaInicio} onChange={(e) => setC({ ...c, vigenciaFim: e.target.value })} obrigatorio />
        </div>
        <CaixaSelecao
          tamanho="admin"
          rotulo="Aplicar sozinho no PIX (não vale no cartão)"
          checked={c.automaticoPix === true}
          onChange={(e) => setC({ ...c, automaticoPix: e.target.checked })}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-admin-rotulo font-semibold">Planos elegíveis</legend>
          {planos.map((p) => (
            <CaixaSelecao
              key={p.id}
              tamanho="admin"
              rotulo={`${p.nome} (${formatarMoeda(p.precoCentavos)})`}
              checked={c.planosElegiveis.includes(p.id)}
              onChange={(e) => setC({ ...c, planosElegiveis: e.target.checked ? [...c.planosElegiveis, p.id] : c.planosElegiveis.filter((id) => id !== p.id) })}
            />
          ))}
          {erros.planos && <p className="text-admin-legenda text-erro">{erros.planos}</p>}
        </fieldset>
        <div className="grid gap-3 tablet:grid-cols-2">
          <Campo tamanho="admin" rotulo="Limite total de usos" inputMode="numeric" value={limiteTexto} onChange={(e) => setLimiteTexto(e.target.value.replace(/\D/g, ''))} ajuda="Deixe em branco para não limitar." erro={erros.limites} />
          <Campo tamanho="admin" rotulo="Limite por pessoa" inputMode="numeric" value={String(c.limitePorPessoa)} onChange={(e) => setC({ ...c, limitePorPessoa: Number(e.target.value.replace(/\D/g, '')) || 0 })} obrigatorio />
        </div>
        <CabecalhoSecao variante="admin" nivel={3} titulo="Simulação" descricao="Valor final e divisão prevista pela regra financeira vigente. Incompatível impede ativar." />
        <Simulacao cupom={atual} planos={escolhidos} />
        {erroGeral && (
          <Alerta tom="erro" titulo="Revise o cupom" urgente>
            {erroGeral}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
