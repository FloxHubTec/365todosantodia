/**
 * B09 e B10 · Planos e benefícios (PROMPT 09, seções 18 a 20). Mesmo catálogo do aplicativo:
 * o que muda aqui aparece em Planos e na liberação dos conteúdos. Mudança de condição comercial
 * vira nova versão (agora ou numa data); quem já assina mantém o que contratou.
 */
import { PLANO_GRATIS, planoLibera } from '@/utils/acessoInstitucional';
import { useMemo, useState } from 'react';
import { ArrowLeft, Copy, Pencil, Plus } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Abas } from '@/components/ui/Abas';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao, GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { provedorDados } from '@/config/ambiente';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { carregarCatalogoAdmin, descartarVersaoFutura, mudarSituacaoPlano, salvarPlano, vincularItem, type MudancaSituacaoPlano, type ResumoCatalogo } from '@/services/gestaoPlanos';
import type { CobrancaPlano, ItemVinculavel, MetodoPagamento, Plano } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { dataCivil, formatarData, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { normalizar } from '@/utils/texto';
import { camposComerciaisAlterados, centavosDoTexto, duplicarPlano, LIMITES_PLANO, ROTULO_CAMPO, SITUACAO_COMERCIAL, situacaoComercial, TEXTO_RENOVACAO_PADRAO, textoDeCentavos, validarPlano, type ErrosPlano } from '@/utils/planos';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const COBRANCA: Record<CobrancaPlano, string> = { unica: 'Pagamento único', recorrente: 'Recorrente' };
const ACAO_SITUACAO: Record<MudancaSituacaoPlano, { texto: string; confirmar: string; mensagem: string }> = {
  ativar: { texto: 'Colocar à venda', confirmar: 'Colocar à venda', mensagem: 'O plano volta a aparecer para novas contratações no aplicativo.' },
  desativar: { texto: 'Tirar de venda', confirmar: 'Tirar de venda', mensagem: 'Novas pessoas não poderão contratar. Quem já assina continua com o acesso até o vencimento.' },
  arquivar: { texto: 'Arquivar', confirmar: 'Arquivar plano', mensagem: 'O plano sai do catálogo e da gestão do dia a dia. Assinaturas existentes continuam valendo.' },
  restaurar: { texto: 'Restaurar', confirmar: 'Restaurar plano', mensagem: 'O plano volta para a lista, ainda fora de venda.' },
};
const assinaturasDo = (r: ResumoCatalogo, id: string) => [...(r.porVersao.get(id)?.values() ?? [])].reduce((a, b) => a + b, 0);

export function PlanosAdmin() {
  const operador = useOperador();
  const consulta = useConsulta(() => carregarCatalogoAdmin(operador), [operador]);
  const dados = consulta.dados;
  const permitido = usePermissao();
  const [parametros] = useSearchParams();

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Planos"
        descricao="Planos oferecidos no aplicativo, seus benefícios e os conteúdos que cada um libera."
        acoes={
          permitido('planos', 'criar') ? (
            <BotaoLink to="/admin/planos/novo" tamanho="admin" icone={Plus}>
              Novo plano
            </BotaoLink>
          ) : undefined
        }
      />
      {(provedorDados === 'mock' || (dados?.catalogo.some((r) => r.atual.ilustrativo) ?? false)) && (
        <Alerta tom="informacao" titulo="Preços ilustrativos" className="mb-4">
          {provedorDados === 'mock'
            ? 'Os valores seguem em demonstração. Nenhuma cobrança é feita.'
            : 'Há planos com valores ainda não aprovados comercialmente. Esta tela não cobra nada.'}
        </Alerta>
      )}
      {dados && dados.alertas.length > 0 && (
        <Alerta tom="atencao" titulo="Pontos de atenção no catálogo" className="mb-4">
          <ul className="list-disc pl-5">
            {dados.alertas.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </Alerta>
      )}
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os planos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <Abas
          rotulo="Planos e benefícios"
          variante="admin"
          abaInicial={parametros.get('aba') === 'beneficios' ? 'beneficios' : undefined}
          abas={[
            { id: 'planos', titulo: 'Planos', conteudo: <ListaPlanos dados={dados} aoMudar={consulta.recarregar} /> },
            { id: 'beneficios', titulo: 'Conteúdos por plano', conteudo: <MatrizBeneficios dados={dados} aoMudar={consulta.recarregar} /> },
          ]}
        />
      )}
    </>
  );
}

function ListaPlanos({ dados, aoMudar }: { dados: ResumoCatalogo; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [mudanca, setMudanca] = useState<{ plano: Plano; acao: MudancaSituacaoPlano } | null>(null);
  const [verArquivados, setVerArquivados] = useState(false);
  const lista = dados.catalogo.filter((r) => verArquivados || !r.atual.arquivadoEm);
  const arquivados = dados.catalogo.filter((r) => r.atual.arquivadoEm).length;

  const confirmar = async () => {
    if (!mudanca) return;
    try {
      await mudarSituacaoPlano(operador, mudanca.plano.id, mudanca.acao);
      mostrar({ tom: 'sucesso', mensagem: `${mudanca.plano.nome}: ${ACAO_SITUACAO[mudanca.acao].texto.toLowerCase()} feito.` });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
    setMudanca(null);
  };

  return (
    <div className="flex flex-col gap-3">
      {arquivados > 0 && <CaixaSelecao tamanho="admin" rotulo={`Mostrar arquivados (${arquivados})`} checked={verArquivados} onChange={(e) => setVerArquivados(e.target.checked)} />}
      <Tabela
        legenda="Planos"
        colunas={[
          { chave: 'nome', titulo: 'Plano', cabecalhoLinha: true, render: (r) => <Link to={`/admin/planos/${r.atual.id}`} className={link}>{r.atual.nome}</Link> },
          { chave: 'duracao', titulo: 'Duração', render: (r) => (r.atual.meses === 1 ? '1 mês' : `${r.atual.meses} meses`) },
          { chave: 'preco', titulo: 'Preço', alinhamento: 'direita', render: (r) => formatarMoeda(r.atual.precoCentavos) },
          { chave: 'cobranca', titulo: 'Cobrança', render: (r) => COBRANCA[r.atual.cobranca] },
          { chave: 'versao', titulo: 'Versão', render: (r) => (r.futura ? `${r.atual.versao}; versão ${r.futura.plano.versao} a partir de ${formatarData(r.futura.aPartirDe)}` : String(r.atual.versao)) },
          { chave: 'situacao', titulo: 'Situação', render: (r) => <SeloStatus tom={SITUACAO_COMERCIAL[situacaoComercial(r.atual)].tom} tamanho="admin">{SITUACAO_COMERCIAL[situacaoComercial(r.atual)].texto}</SeloStatus> },
          {
            chave: 'assinaturas',
            titulo: 'Assinaturas',
            alinhamento: 'direita',
            render: (r) => {
              const n = assinaturasDo(dados, r.atual.id);
              return n > 0 && permitido('assinaturas') ? <Link to={`/admin/assinaturas?planoId=${r.atual.id}`} className={link}>{formatarNumero(n)}</Link> : formatarNumero(n);
            },
          },
          {
            chave: 'acoes',
            titulo: 'Ações',
            render: (r) => {
              const s = situacaoComercial(r.atual);
              const acoes: MudancaSituacaoPlano[] = s === 'comercializado' ? ['desativar'] : s === 'inativo' ? ['ativar', 'arquivar'] : ['restaurar'];
              return (
                <span className="flex flex-wrap gap-2">
                  <BotaoLink to={`/admin/planos/${r.atual.id}`} tamanho="adminPequeno" variante="secundario" icone={Pencil}>
                    {permitido('planos', 'editar') ? 'Editar' : 'Ver'}
                  </BotaoLink>
                  {permitido('planos', 'criar') && (
                    <BotaoLink to={`/admin/planos/novo?duplicar=${r.atual.id}`} tamanho="adminPequeno" variante="secundario" icone={Copy}>
                      Duplicar
                    </BotaoLink>
                  )}
                  {permitido('planos', 'aprovar') &&
                    acoes.map((a) => (
                      <Botao key={a} tamanho="adminPequeno" variante="terciario" onClick={() => setMudanca({ plano: r.atual, acao: a })}>
                        {ACAO_SITUACAO[a].texto}
                      </Botao>
                    ))}
                </span>
              );
            },
          },
        ]}
        itens={lista}
        chaveItem={(r) => r.atual.id}
        vazio={<EstadoVazio titulo="Nenhum plano cadastrado" />}
      />
      <DialogoConfirmacao
        aberto={!!mudanca}
        aoFechar={() => setMudanca(null)}
        aoConfirmar={() => void confirmar()}
        titulo={mudanca ? `${ACAO_SITUACAO[mudanca.acao].confirmar}: ${mudanca.plano.nome}?` : ''}
        mensagem={mudanca ? ACAO_SITUACAO[mudanca.acao].mensagem : ''}
        textoConfirmar={mudanca ? ACAO_SITUACAO[mudanca.acao].confirmar : ''}
        textoCancelar="Voltar"
        critico={mudanca?.acao === 'arquivar' || mudanca?.acao === 'desativar'}
        tamanho="admin"
      />
    </div>
  );
}

function MatrizBeneficios({ dados, aoMudar }: { dados: ResumoCatalogo; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [termo, setTermo] = useState('');
  const planos = dados.catalogo.map((r) => r.atual).filter((p) => !p.arquivadoEm);
  const todos = planos.map((p) => p.id);
  const podeMudar = permitido('planos', 'gerenciar');
  const itens = useMemo(() => dados.itens.filter((i) => !termo || normalizar(i.titulo).includes(normalizar(termo))), [dados.itens, termo]);
  const libera = (i: ItemVinculavel, planoId: string) => planoLibera(i.planosAutorizados, planoId);
  const fixo = (i: ItemVinculavel, planoId: string) => i.bloqueado || (planoId === PLANO_GRATIS && i.formato === 'E-book');

  const alternar = async (i: ItemVinculavel, planoId: string, incluir: boolean) => {
    try {
      await vincularItem(operador, i, planoId, incluir, todos);
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-admin-corpo text-texto-secundario">
        Marque em quais planos cada coleção ou conteúdo fica liberado. A mudança vale na hora para o aplicativo e fica registrada. {podeMudar ? '' : 'Seu perfil pode consultar, mas não alterar.'}
      </p>
      <CampoBusca tamanho="admin" rotulo="Buscar conteúdo ou coleção" aoBuscar={setTermo} />
      <Tabela
        legenda="Conteúdos por plano"
        colunas={[
          { chave: 'titulo', titulo: 'Conteúdo ou coleção', cabecalhoLinha: true, render: (i) => <span className="flex flex-col"><span>{i.titulo}</span><span className="text-admin-legenda text-texto-secundario">{i.formato}{i.programado ? ' · liberação programada' : ''}{i.bloqueado ? ' · liberação definida pela coordenação' : ''}</span></span> },
          ...planos.map((p) => ({
            chave: p.id,
            titulo: p.nome,
            alinhamento: 'centro' as const,
            render: (i: ItemVinculavel) =>
              podeMudar && !fixo(i, p.id) ? (
                <CaixaSelecao tamanho="admin" className="justify-center" rotulo={<span className="sr-only">{`${i.titulo} no plano ${p.nome}`}</span>} checked={libera(i, p.id)} onChange={(e) => void alternar(i, p.id, e.target.checked)} />
              ) : libera(i, p.id) ? (
                'Liberado'
              ) : (
                'Não'
              ),
          })),
        ]}
        itens={itens}
        chaveItem={(i) => `${i.tipo}-${i.id}`}
        vazio={<EstadoVazio titulo="Nada encontrado" descricao="Revise a busca." />}
      />
    </div>
  );
}

type Formulario = Omit<Plano, 'precoCentavos' | 'beneficios'> & { preco: string; beneficiosTexto: string };

const paraFormulario = (p: Plano): Formulario => ({ ...p, preco: textoDeCentavos(p.precoCentavos), beneficiosTexto: p.beneficios.join('\n') });
const doFormulario = (f: Formulario): Plano => {
  const { preco, beneficiosTexto, ...resto } = f;
  return { ...resto, precoCentavos: centavosDoTexto(preco) ?? 0, beneficios: beneficiosTexto.split('\n').map((b) => b.trim()).filter(Boolean) };
};

const PLANO_VAZIO = (id: string): Plano => ({ id, nome: '', descricao: '', meses: 1, precoCentavos: 0, beneficios: [], ativo: false, ilustrativo: false, versao: 1, cobranca: 'unica', metodos: ['pix', 'cartao'], parcelasMaximas: 1, renovacao: TEXTO_RENOVACAO_PADRAO.unica, arquivadoEm: null });

export function EditorPlano() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const operador = useOperador();
  const consulta = useConsulta(() => carregarCatalogoAdmin(operador), [operador]);
  const dados = consulta.dados;
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o plano" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!dados) return <Carregando />;
  const registro = id ? dados.catalogo.find((r) => r.atual.id === id) : undefined;
  if (id && !registro) return <EstadoVazio nivelTitulo={1} titulo="Plano não encontrado" acao={<BotaoLink to="/admin/planos" tamanho="admin">Ver planos</BotaoLink>} />;
  const origem = dados.catalogo.find((r) => r.atual.id === parametros.get('duplicar'))?.atual;
  // A chave remonta o formulário quando muda o plano aberto.
  return <FormularioPlano key={registro ? `${registro.atual.id}-${registro.atual.versao}-${registro.futura?.aPartirDe ?? ''}` : 'novo'} dados={dados} registro={registro} origem={origem} aoMudar={consulta.recarregar} />;
}

function FormularioPlano({ dados, registro, origem, aoMudar }: { dados: ResumoCatalogo; registro?: ResumoCatalogo['catalogo'][number]; origem?: Plano; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const novo = !registro;
  const inicial = useMemo(() => registro?.atual ?? (origem ? duplicarPlano(origem, crypto.randomUUID()) : PLANO_VAZIO(crypto.randomUUID())), [registro, origem]);
  const [f, setF] = useState<Formulario>(() => paraFormulario(inicial));
  const [quando, setQuando] = useState<'agora' | 'data'>('agora');
  const [aPartirDe, setAPartirDe] = useState('');
  const [erros, setErros] = useState<ErrosPlano>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [descartando, setDescartando] = useState(false);

  const podeTexto = novo ? permitido('planos', 'criar') : permitido('planos', 'editar');
  const podeCondicoes = novo ? permitido('planos', 'criar') : permitido('planos', 'aprovar');
  const podeBeneficios = novo ? permitido('planos', 'criar') : permitido('planos', 'gerenciar');
  const plano = doFormulario(f);
  const alterados = novo ? [] : camposComerciaisAlterados(inicial, plano);
  const mudar = (m: Partial<Formulario>) => setF((atual) => ({ ...atual, ...m }));

  const salvar = async () => {
    const encontrados = validarPlano(plano, dados.catalogo.map((r) => r.atual));
    if (centavosDoTexto(f.preco) === null) encontrados.precoCentavos = 'Escreva o preço como 49,90.';
    setErros(encontrados);
    const dataInvalida = alterados.length > 0 && quando === 'data' && (!aPartirDe || aPartirDe <= dataCivil());
    if (Object.keys(encontrados).length || dataInvalida) {
      setErroGeral(dataInvalida ? 'Escolha uma data futura para a nova versão.' : 'Revise os campos destacados.');
      return;
    }
    setSalvando(true);
    setErroGeral(null);
    try {
      const resultado = await salvarPlano(operador, plano, alterados.length && quando === 'data' ? new Date(`${aPartirDe}T00:00:00-03:00`).toISOString() : null);
      mostrar({ tom: 'sucesso', mensagem: novo ? 'Plano criado, fora de venda até ser ativado.' : resultado.futura && alterados.length ? `Versão ${resultado.futura.plano.versao} programada.` : alterados.length ? `Versão ${resultado.atual.versao} em vigor.` : 'Alterações salvas.' });
      if (novo) void navegar(`/admin/planos/${plano.id}`, { replace: true });
      else aoMudar();
    } catch (e) {
      setErroGeral(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };

  const descartar = async () => {
    if (!registro) return;
    try {
      await descartarVersaoFutura(operador, registro.atual.id, registro.atual.nome);
      mostrar({ tom: 'sucesso', mensagem: 'Versão futura descartada.' });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
    setDescartando(false);
  };

  const versoes = registro ? [{ versao: registro.atual.versao, plano: registro.atual, vigenteDesde: registro.atual.vigenteDesde ?? null, vigenteAte: null as string | null, alteradaPor: 'Versão atual' }, ...registro.versoes] : [];
  const porVersao = registro ? dados.porVersao.get(registro.atual.id) : undefined;

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={novo ? (origem ? `Novo plano a partir de ${origem.nome}` : 'Novo plano') : registro.atual.nome}
        descricao={novo ? 'O plano nasce fora de venda. Coloque à venda depois de revisar.' : `Versão ${registro.atual.versao}, ${SITUACAO_COMERCIAL[situacaoComercial(registro.atual)].texto.toLowerCase()}.`}
        antes={
          <BotaoLink to="/admin/planos" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Planos
          </BotaoLink>
        }
      />
      {registro?.futura && (
        <Alerta
          tom="informacao"
          titulo={`Versão ${registro.futura.plano.versao} programada para ${formatarData(registro.futura.aPartirDe)}`}
          className="mb-6"
          acao={
            permitido('planos', 'aprovar') ? (
              <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setDescartando(true)}>
                Descartar versão futura
              </Botao>
            ) : undefined
          }
        >
          Preço {formatarMoeda(registro.futura.plano.precoCentavos)} por {registro.futura.plano.meses} {registro.futura.plano.meses === 1 ? 'mês' : 'meses'}. Definida por {registro.futura.alteradaPor}.
        </Alerta>
      )}
      <form
        noValidate
        className="flex max-w-3xl flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void salvar();
        }}
      >
        <fieldset className="flex flex-col gap-4" disabled={!podeTexto}>
          <legend className="mb-2 text-admin-subtitulo font-semibold">Apresentação</legend>
          <Campo tamanho="admin" rotulo="Nome" value={f.nome} onChange={(e) => mudar({ nome: e.target.value })} maxLength={LIMITES_PLANO.nomeMaximo} erro={erros.nome} obrigatorio />
          <AreaTexto tamanho="admin" rotulo="Descrição" value={f.descricao} onChange={(e) => mudar({ descricao: e.target.value })} rows={2} maxLength={200} erro={erros.descricao} obrigatorio />
          <AreaTexto tamanho="admin" rotulo="Como funciona a renovação" value={f.renovacao} onChange={(e) => mudar({ renovacao: e.target.value })} rows={2} maxLength={300} erro={erros.renovacao} obrigatorio />
        </fieldset>
        <fieldset className="flex flex-col gap-4" disabled={!podeCondicoes}>
          <legend className="mb-2 text-admin-subtitulo font-semibold">Condições comerciais</legend>
          {!podeCondicoes && <p className="text-admin-legenda text-texto-secundario">Preço e condições só podem ser alterados por quem aprova planos.</p>}
          <div className="grid gap-4 tablet:grid-cols-2">
            <Campo tamanho="admin" rotulo="Preço (R$)" inputMode="decimal" value={f.preco} onChange={(e) => mudar({ preco: e.target.value })} erro={erros.precoCentavos} ajuda="Ilustrativo. Exemplo: 49,90" obrigatorio />
            <Campo tamanho="admin" rotulo="Duração em meses" type="number" min={1} max={LIMITES_PLANO.mesesMaximo} value={f.meses} onChange={(e) => mudar({ meses: Number(e.target.value) })} erro={erros.meses} obrigatorio />
          </div>
          <GrupoOpcoes
            tamanho="admin"
            legenda="Cobrança"
            nome="cobranca"
            valor={f.cobranca}
            aoMudar={(v) => mudar({ cobranca: v as CobrancaPlano, parcelasMaximas: v === 'recorrente' ? 1 : f.parcelasMaximas, renovacao: f.renovacao === TEXTO_RENOVACAO_PADRAO[f.cobranca] ? TEXTO_RENOVACAO_PADRAO[v as CobrancaPlano] : f.renovacao })}
            opcoes={[
              { valor: 'unica', texto: 'Pagamento único', descricao: 'A pessoa paga o período e decide se renova.' },
              { valor: 'recorrente', texto: 'Recorrente', descricao: 'A cobrança se repete enquanto a renovação automática estiver ligada.' },
            ]}
          />
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-admin-rotulo font-semibold">Formas de pagamento</legend>
            {(['pix', 'cartao'] as MetodoPagamento[]).map((m) => (
              <CaixaSelecao key={m} tamanho="admin" rotulo={m === 'pix' ? 'PIX' : 'Cartão de crédito'} checked={f.metodos.includes(m)} onChange={(e) => mudar({ metodos: e.target.checked ? [...f.metodos, m] : f.metodos.filter((x) => x !== m) })} />
            ))}
            {erros.metodos && <p className="text-admin-legenda text-erro">{erros.metodos}</p>}
          </fieldset>
          <Campo tamanho="admin" rotulo="Parcelas máximas no cartão" type="number" min={1} max={LIMITES_PLANO.parcelasMaximo} value={f.parcelasMaximas} onChange={(e) => mudar({ parcelasMaximas: Number(e.target.value) })} erro={erros.parcelasMaximas} ajuda="1 significa sem parcelamento." />
        </fieldset>
        <fieldset className="flex flex-col gap-2" disabled={!podeBeneficios}>
          <legend className="mb-2 text-admin-subtitulo font-semibold">Benefícios</legend>
          <AreaTexto tamanho="admin" rotulo="Benefícios, um por linha" value={f.beneficiosTexto} onChange={(e) => mudar({ beneficiosTexto: e.target.value })} rows={5} erro={erros.beneficios} obrigatorio />
          <p className="text-admin-legenda text-texto-secundario">Os conteúdos liberados por plano ficam na aba Conteúdos por plano.</p>
        </fieldset>

        {alterados.length > 0 && (
          <section className="flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-4" aria-labelledby="nova-versao">
            <h2 id="nova-versao" className="text-admin-subtitulo font-semibold">
              Nova versão {inicial.versao + 1}
            </h2>
            <p className="text-admin-corpo">Muda: {alterados.map((c) => ROTULO_CAMPO[c]).join(', ')}. Quem já assina mantém as condições contratadas.</p>
            <GrupoOpcoes
              tamanho="admin"
              legenda="Quando vale"
              nome="quando"
              valor={quando}
              aoMudar={(v) => setQuando(v as 'agora' | 'data')}
              opcoes={[
                { valor: 'agora', texto: 'Agora', descricao: 'Novas contratações já usam a nova versão.' },
                { valor: 'data', texto: 'A partir de uma data', descricao: 'Até lá, segue a versão atual.' },
              ]}
            />
            {quando === 'data' && <Campo tamanho="admin" type="date" rotulo="A partir de" value={aPartirDe} min={dataCivil()} onChange={(e) => setAPartirDe(e.target.value)} obrigatorio />}
          </section>
        )}

        {erroGeral && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erroGeral}
          </Alerta>
        )}
        {(podeTexto || podeCondicoes || podeBeneficios) && (
          <div className="flex flex-wrap gap-3">
            <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando">
              {novo ? 'Criar plano' : alterados.length ? 'Salvar nova versão' : 'Salvar alterações'}
            </Botao>
            <BotaoLink to="/admin/planos" tamanho="admin" variante="secundario">
              Cancelar
            </BotaoLink>
          </div>
        )}
      </form>

      {registro && (
        <section aria-labelledby="historico-versoes" className="mt-10 flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="historico-versoes" titulo="Histórico de versões" descricao="Cada assinatura guarda a versão contratada. Versões antigas nunca são recalculadas." />
          <Tabela
            legenda="Histórico de versões"
            colunas={[
              { chave: 'versao', titulo: 'Versão', cabecalhoLinha: true, render: (v) => String(v.versao) },
              { chave: 'preco', titulo: 'Preço', alinhamento: 'direita', render: (v) => formatarMoeda(v.plano.precoCentavos) },
              { chave: 'meses', titulo: 'Duração', render: (v) => `${v.plano.meses} ${v.plano.meses === 1 ? 'mês' : 'meses'}` },
              { chave: 'vigencia', titulo: 'Vigência', render: (v) => `${v.vigenteDesde ? formatarData(v.vigenteDesde) : 'Desde o início'} a ${v.vigenteAte ? formatarData(v.vigenteAte) : 'hoje'}` },
              { chave: 'por', titulo: 'Alterada por', render: (v) => v.alteradaPor },
              { chave: 'assinaturas', titulo: 'Assinaturas nesta versão', alinhamento: 'direita', render: (v) => formatarNumero(porVersao?.get(v.versao) ?? 0) },
            ]}
            itens={versoes}
            chaveItem={(v) => String(v.versao)}
            vazio={null}
          />
        </section>
      )}
      <DialogoConfirmacao
        aberto={descartando}
        aoFechar={() => setDescartando(false)}
        aoConfirmar={() => void descartar()}
        titulo="Descartar a versão futura?"
        mensagem="A versão atual continua valendo e nada muda para quem assina."
        textoConfirmar="Descartar"
        textoCancelar="Manter"
        critico
        tamanho="admin"
      />
    </>
  );
}
