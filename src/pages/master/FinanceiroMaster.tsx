/**
 * ADM Master (PROMPT 13): C14 · Beneficiários, C15 · Beneficiário, C16 · Regras de split, C17 ·
 * Nova versão de regra e C12 · Pagamentos (credenciais do gateway no cofre, webhook e capacidades).
 * Toda alteração tem motivo e fica no histórico.
 */
import { useState, type FormEvent } from 'react';
import { ArrowLeft, ExternalLink, Plus } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Interruptor } from '@/components/ui/Escolhas';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { servidorUrl } from '@/config/ambiente';
import { TARIFAS_ASAAS } from '@/config/financeiro';
import {
  CAPACIDADES_GATEWAY,
  ITENS_CONFIGURACAO_GATEWAY,
  NOME_BENEFICIARIO,
  ROTULO_MODALIDADE,
  ROTULO_PROVEDOR,
  ROTULO_RESPONSAVEL,
  ROTULO_SITUACAO_REGRA,
  ROTULO_STATUS_CADASTRAL,
  ROTULO_VERIFICACAO,
  URL_DOCUMENTACAO_ASAAS,
} from '@/config/split';
import { useOperador } from '@/features/administracao/comum';
import { EditorCredenciais } from '@/features/integracoes/Credenciais';
import { centavosDoTexto, linkTexto, Selo, textoDeCentavos } from '@/features/financeiro/comum';
import { AvisoSplit } from '@/features/financeiro/split';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { obterIntegracoes } from '@/services/integracoes';
import { alterarBeneficiario, beneficiariosFaltando, criarBeneficiario, criarRegra, listarBeneficiarios, listarRegras, obterBeneficiario, obterGateway, salvarGateway } from '@/services/split';
import type { BeneficiarioChave, CapacidadeGateway, ConfiguracaoGateway, ModalidadeTarifas, ResponsavelTarifa, SituacaoVerificacao, StatusCadastral } from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { dataCivil, formatarDataHora, formatarMoeda, formatarTelefone } from '@/utils/formatacao';
import { somarDias } from '@/utils/datas';
import { formatarDataCivil } from '@/utils/periodos';

const NOME_ESTRUTURA = { conta_principal: 'Conta principal do provedor', subconta: 'Subconta ou conta vinculada', carteira: 'Carteira financeira', conta_beneficiaria: 'Conta beneficiária no provedor', conta_bancaria: 'Conta bancária de destino' } as const;

const errosDoCampo = (e: unknown) => (e instanceof ErroEditorial ? Object.fromEntries(e.faltas.map((f) => [f.campo, f.texto])) : {});

/* ---------- C14 · Beneficiários ---------- */

export function BeneficiariosMaster() {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => listarBeneficiarios(operador), [operador]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Enquanto a lista não chegou, não afirma que falta cadastro.
  const faltando = consulta.dados ? beneficiariosFaltando(consulta.dados) : [];

  const criar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErros({});
    setErroGeral(null);
    setEnviando(true);
    try {
      const b = await criarBeneficiario(
        operador,
        String(f.get('chave')) as BeneficiarioChave,
        { nomeFantasia: String(f.get('nomeFantasia') ?? ''), contatoEmail: String(f.get('contatoEmail') ?? ''), contatoTelefone: String(f.get('contatoTelefone') ?? '') },
        String(f.get('motivo') ?? ''),
      );
      mostrar({ tom: 'sucesso', mensagem: `${b.nomeFantasia} criado. Complete os dados na ficha.` });
      consulta.recarregar();
    } catch (x) {
      setErros(errosDoCampo(x));
      setErroGeral(mensagemDeErro(x));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Beneficiários" descricao="As duas empresas que recebem a divisão das vendas. Dados fictícios na demonstração; nenhum dado bancário real é pedido." />
      <AvisoSplit />
      {faltando.length > 0 && (
        <section aria-labelledby="sec-ben-criar" className="mb-8 flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-ben-criar" titulo="Cadastrar beneficiário" descricao="Só aparece a empresa ainda sem cadastro. Depois de criar, complete Wallet ID, CNPJ e conta na ficha." />
          <form onSubmit={criar} className="flex max-w-2xl flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label="Cadastrar beneficiário" noValidate>
            <Seletor tamanho="admin" rotulo="Empresa" name="chave" opcoes={faltando.map((chave) => ({ valor: chave, texto: NOME_BENEFICIARIO[chave] }))} />
            <Campo tamanho="admin" rotulo="Nome fantasia" name="nomeFantasia" erro={erros.nomeFantasia} obrigatorio />
            <Campo tamanho="admin" rotulo="E-mail de contato" name="contatoEmail" type="email" erro={erros.contatoEmail} obrigatorio />
            <Campo tamanho="admin" rotulo="Telefone de contato" name="contatoTelefone" inputMode="tel" ajuda="DDD e número. Opcional." erro={erros.contatoTelefone} />
            <AreaTexto tamanho="admin" rotulo="Motivo do cadastro" name="motivo" erro={erros.motivo} obrigatorio />
            {erroGeral && !Object.keys(erros).length && <Alerta tom="erro" titulo={erroGeral} />}
            <div>
              <Botao type="submit" tamanho="admin" carregando={enviando}>
                Criar beneficiário
              </Botao>
            </div>
          </form>
        </section>
      )}
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os beneficiários" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Beneficiários"
          colunas={[
            {
              chave: 'nome',
              titulo: 'Empresa',
              cabecalhoLinha: true,
              render: (b) => (
                <Link to={`/master/financeiro/beneficiarios/${b.id}`} className={linkTexto}>
                  {b.nomeFantasia}
                </Link>
              ),
            },
            { chave: 'razao', titulo: 'Razão social', render: (b) => b.razaoSocial },
            { chave: 'cnpj', titulo: 'CNPJ (fictício)', render: (b) => b.cnpj },
            { chave: 'carteira', titulo: 'Carteira', render: (b) => b.carteiraId },
            { chave: 'status', titulo: 'Situação cadastral', render: (b) => <Selo tom={b.statusCadastral === 'ativo' ? 'sucesso' : b.statusCadastral === 'suspenso' ? 'erro' : 'atencao'}>{ROTULO_STATUS_CADASTRAL[b.statusCadastral]}</Selo> },
          ]}
          itens={consulta.dados ?? []}
          chaveItem={(b) => b.id}
          carregando={consulta.situacao === 'carregando'}
          vazio={<EstadoVazio titulo="Nenhum beneficiário" />}
        />
      )}
    </>
  );
}

/* ---------- C15 · Beneficiário ---------- */

export function BeneficiarioMaster() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  // O identificador vem da lista: no modo simulado é a chave da empresa; no banco, o id da linha.
  const consulta = useConsulta(() => (id ? obterBeneficiario(operador, id as BeneficiarioChave) : Promise.resolve(null)), [operador, id]);
  const [editando, setEditando] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const voltar = (
    <BotaoLink to="/master/financeiro/beneficiarios" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Beneficiários
    </BotaoLink>
  );
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o beneficiário" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  const d = consulta.dados;
  if (!d) return <CabecalhoPagina variante="admin" titulo="Beneficiário não encontrado" descricao="Confira o endereço ou volte à lista." antes={voltar} />;
  const b = d.beneficiario;

  const salvar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErros({});
    setErroGeral(null);
    try {
      await alterarBeneficiario(
        operador,
        b.id,
        {
          nomeFantasia: String(f.get('nomeFantasia') ?? ''),
          contatoEmail: String(f.get('contatoEmail') ?? ''),
          contatoTelefone: String(f.get('contatoTelefone') ?? ''),
          statusCadastral: String(f.get('statusCadastral')) as StatusCadastral,
          razaoSocial: String(f.get('razaoSocial') ?? ''),
          cnpj: String(f.get('cnpj') ?? ''),
          carteiraId: String(f.get('carteiraId') ?? ''),
          chavePix: String(f.get('chavePix') ?? ''),
          contaDestino: {
            ...b.contaDestino,
            descricao: String(f.get('contaDestinoDescricao') ?? ''),
            titular: String(f.get('contaDestinoTitular') ?? ''),
          },
        },
        String(f.get('motivo') ?? ''),
      );
      mostrar({ tom: 'sucesso', mensagem: 'Cadastro atualizado e registrado no histórico.' });
      setEditando(false);
      consulta.recarregar();
    } catch (x) {
      setErros(errosDoCampo(x));
      setErroGeral(mensagemDeErro(x));
    }
  };

  const linhas: Array<[string, string]> = [
    ['Identificador', b.id],
    ['Razão social', b.razaoSocial],
    ['Nome fantasia', b.nomeFantasia],
    ['CNPJ (fictício)', b.cnpj],
    ['Responsável legal', b.responsavelLegal],
    ['Contato', `${b.contatoEmail} · ${formatarTelefone(b.contatoTelefone)}`],
    ['Conta no provedor', b.contaGateway ?? 'A definir com o provedor escolhido'],
    ['Identificador de carteira', b.carteiraId],
    ['Situação cadastral', ROTULO_STATUS_CADASTRAL[b.statusCadastral]],
    ['Conta bancária de destino', `${b.contaDestino.descricao} · ${b.contaDestino.titular}`],
    ['Chave PIX', b.chavePix ?? 'Não informada'],
    ['Administradores financeiros autorizados', d.administradores.join(', ') || 'Nenhum'],
    ['Regra financeira associada', `${d.regra.versao}: ${formatarMoeda(d.regra.valorMesFloxhubCentavos)} por mês para a FloxHub`],
  ];

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={b.nomeFantasia}
        descricao={`Atualizado em ${formatarDataHora(b.atualizadoEm)} por ${b.atualizadoPor}.`}
        antes={voltar}
        acoes={
          permitido('split', 'editar') && !editando ? (
            <Botao tamanho="admin" variante="secundario" onClick={() => setEditando(true)}>
              Editar cadastro
            </Botao>
          ) : undefined
        }
      />
      <AvisoSplit />
      <div className="flex flex-col gap-8">
        {editando ? (
          <form onSubmit={salvar} className="flex max-w-2xl flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label="Editar cadastro do beneficiário">
            <Campo tamanho="admin" rotulo="Nome fantasia" name="nomeFantasia" defaultValue={b.nomeFantasia} erro={erros.nomeFantasia} obrigatorio />
            <Campo tamanho="admin" rotulo="Razão social" name="razaoSocial" defaultValue={b.razaoSocial} erro={erros.razaoSocial} />
            <Campo tamanho="admin" rotulo="CNPJ" name="cnpj" inputMode="numeric" defaultValue={b.cnpj} erro={erros.cnpj} />
            <Campo tamanho="admin" rotulo="Wallet ID (conta Asaas)" name="carteiraId" defaultValue={b.carteiraId} erro={erros.carteiraId} obrigatorio />
            <Campo tamanho="admin" rotulo="E-mail de contato" name="contatoEmail" type="email" defaultValue={b.contatoEmail} erro={erros.contatoEmail} obrigatorio />
            <Campo tamanho="admin" rotulo="Telefone de contato" name="contatoTelefone" defaultValue={b.contatoTelefone} />
            <Campo tamanho="admin" rotulo="Chave PIX" name="chavePix" defaultValue={b.chavePix ?? ''} erro={erros.chavePix} />
            <Campo tamanho="admin" rotulo="Descrição da conta de destino" name="contaDestinoDescricao" defaultValue={b.contaDestino.descricao} erro={erros.contaDestino} />
            <Campo tamanho="admin" rotulo="Titular da conta de destino" name="contaDestinoTitular" defaultValue={b.contaDestino.titular} />
            <Seletor tamanho="admin" rotulo="Situação cadastral" name="statusCadastral" opcoes={(Object.keys(ROTULO_STATUS_CADASTRAL) as StatusCadastral[]).map((valor) => ({ valor, texto: ROTULO_STATUS_CADASTRAL[valor] }))} defaultValue={b.statusCadastral} />
            <AreaTexto tamanho="admin" rotulo="Motivo da alteração" name="motivo" erro={erros.motivo} obrigatorio />
            <p className="text-admin-legenda text-texto-secundario">O Wallet ID é o identificador único da conta Asaas, usado no split e nas transferências entre contas. A validação bancária acontece com o provedor.</p>
            {erroGeral && !Object.keys(erros).length && <Alerta tom="erro" titulo={erroGeral} />}
            <div className="flex flex-wrap gap-3">
              <Botao type="submit" tamanho="admin">
                Salvar alteração
              </Botao>
              <Botao type="button" tamanho="admin" variante="secundario" onClick={() => setEditando(false)}>
                Cancelar
              </Botao>
            </div>
          </form>
        ) : (
          <dl className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
            {linhas.map(([t, v]) => (
              <div key={t} className="rounded-medio border border-borda bg-superficie p-4">
                <dt className="text-admin-legenda text-texto-secundario">{t}</dt>
                <dd className="text-admin-corpo font-semibold break-words">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <section aria-labelledby="sec-estruturas" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-estruturas" titulo="Contas e carteiras" descricao="Estruturas diferentes, que não se confundem. A empresa emissora das cobranças ainda não foi definida." />
          <Tabela
            legenda="Contas e carteiras"
            colunas={[
              { chave: 'tipo', titulo: 'Estrutura', cabecalhoLinha: true, render: (x) => NOME_ESTRUTURA[x.tipo] },
              { chave: 'id', titulo: 'Identificador', render: (x) => x.identificador ?? 'A definir' },
              { chave: 'situacao', titulo: 'Situação', render: (x) => x.situacao },
            ]}
            itens={b.estruturas}
            chaveItem={(x) => x.tipo}
            vazio={null}
          />
        </section>
        <section aria-labelledby="sec-benef-hist" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-benef-hist" titulo="Histórico" descricao="Somente inserção." />
          <Tabela
            legenda="Histórico do beneficiário"
            colunas={[
              { chave: 'em', titulo: 'Quando', render: (h) => formatarDataHora(h.em) },
              { chave: 'detalhe', titulo: 'O que mudou', cabecalhoLinha: true, render: (h) => h.detalhe },
              { chave: 'por', titulo: 'Responsável', render: (h) => h.por },
            ]}
            itens={d.historico}
            chaveItem={(h) => h.id}
            vazio={<EstadoVazio titulo="Nenhuma alteração registrada" descricao="O cadastro está como foi criado na demonstração." />}
          />
        </section>
      </div>
    </>
  );
}

/* ---------- C16 · Regras de split ---------- */

export function RegrasSplitMaster() {
  const operador = useOperador();
  const permitido = usePermissao();
  const consulta = useConsulta(() => listarRegras(operador), [operador]);
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Regras de split"
        descricao="Valor por mês contratado da FloxHub, por versão. Cada venda guarda a versão em vigor quando foi feita; uma nova versão nunca muda vendas anteriores."
        acoes={
          permitido('split', 'criar') ? (
            <BotaoLink to="/master/financeiro/regras/nova" tamanho="admin" icone={Plus}>
              Nova versão
            </BotaoLink>
          ) : undefined
        }
      />
      <AvisoSplit />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as regras" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Versões da regra de split"
          colunas={[
            { chave: 'versao', titulo: 'Versão', cabecalhoLinha: true, render: (r) => r.versao },
            { chave: 'valor', titulo: 'Valor por mês', alinhamento: 'direita', render: (r) => formatarMoeda(r.valorMesFloxhubCentavos) },
            { chave: 'vigencia', titulo: 'Vigência', render: (r) => `${formatarDataCivil(r.vigenteDesde)}${r.vigenteAte ? ` a ${formatarDataCivil(r.vigenteAte)}` : ' em diante'}` },
            { chave: 'tarifas', titulo: 'Tarifas', render: (r) => ROTULO_MODALIDADE[r.tarifas.modalidade] },
            { chave: 'parametros', titulo: 'Imposto e reserva', render: (r) => `${((r.parametros?.impostoPercentualBp ?? 0) / 100).toLocaleString('pt-BR')}% · ${r.parametros?.reservaReembolsoDias ?? 0} dias${r.parametros?.emitirNfAutomaticamente ? ' · NF automática' : ''}` },
            { chave: 'situacao', titulo: 'Situação', render: (r) => <Selo tom={r.situacao === 'vigente' ? 'sucesso' : r.situacao === 'programada' ? 'informacao' : 'neutro'}>{ROTULO_SITUACAO_REGRA[r.situacao]}</Selo> },
            { chave: 'obs', titulo: 'Observação', render: (r) => r.observacao },
            { chave: 'por', titulo: 'Criada', render: (r) => `${formatarDataHora(r.criadaEm)} por ${r.criadaPor}` },
          ]}
          itens={consulta.dados ?? []}
          chaveItem={(r) => r.versao}
          carregando={consulta.situacao === 'carregando'}
          vazio={null}
        />
      )}
    </>
  );
}

/* ---------- C17 · Nova versão de regra ---------- */

const RESPONSAVEIS = (['floxhub', 'casa365', 'rateio', 'a_definir'] as ResponsavelTarifa[]).map((valor) => ({ valor, texto: ROTULO_RESPONSAVEL[valor] }));

export function NovaRegraSplit() {
  const operador = useOperador();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => listarRegras(operador), [operador]);
  const [modalidade, setModalidade] = useState<ModalidadeTarifas>('a_definir');
  const [emitirNf, setEmitirNf] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [previa, setPrevia] = useState<{ mensal: number; trimestral: number; anual: number } | null>(null);
  const voltar = (
    <BotaoLink to="/master/financeiro/regras" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Regras de split
    </BotaoLink>
  );
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir a nova versão" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando />;
  const atual = consulta.dados.find((r) => r.situacao === 'vigente') ?? consulta.dados[0];
  const amanha = somarDias(dataCivil(), 1);
  // A versão é numérica no banco: a próxima é a maior existente mais um.
  const proximaVersao = Math.max(0, ...consulta.dados.map((r) => Number(r.versao)).filter((n) => Number.isFinite(n))) + 1;

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = (k: string) => String(f.get(k) ?? '');
    const valor = centavosDoTexto(texto('valor'));
    setErros({});
    const rateio = Number(texto('rateio').replace(',', '.') || '50');
    const imposto = Number(texto('imposto').replace(',', '.'));
    const reserva = Number(texto('reserva').replace(',', '.'));
    try {
      const regra = await criarRegra(operador, {
        versao: texto('versao').trim(),
        valorMesFloxhubCentavos: valor ?? 0,
        vigenteDesde: texto('vigencia'),
        tarifas: {
          modalidade,
          responsavel: (texto('responsavel') as 'floxhub' | 'casa365') || 'casa365',
          rateioFloxhubBp: Number.isFinite(rateio) ? Math.round(rateio * 100) : -1,
          porForma: { pix: (texto('pix') as ResponsavelTarifa) || 'a_definir', cartao: (texto('cartao') as ResponsavelTarifa) || 'a_definir' },
          porTipo: {},
        },
        parametros: {
          impostoPercentualBp: Number.isFinite(imposto) ? Math.round(imposto * 100) : -1,
          reservaReembolsoDias: Number.isFinite(reserva) ? Math.round(reserva) : -1,
          emitirNfAutomaticamente: emitirNf,
          tarifasAsaas: TARIFAS_ASAAS as unknown as Record<string, unknown>,
        },
        observacao: texto('observacao'),
      });
      mostrar({ tom: 'sucesso', mensagem: `Versão ${regra.versao} programada para ${formatarDataCivil(regra.vigenteDesde)}. Vendas anteriores mantêm a regra delas.` });
      navegar('/master/financeiro/regras');
    } catch (x) {
      setErros(x instanceof ErroEditorial ? errosDoCampo(x) : { geral: mensagemDeErro(x) });
    }
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Nova versão de regra" descricao={`Vigente hoje: ${atual?.versao ?? 'nenhuma'}, ${atual ? formatarMoeda(atual.valorMesFloxhubCentavos) : ''} por mês. A nova versão começa numa data futura e vale só para vendas a partir dela.`} antes={voltar} />
      <AvisoSplit />
      <form onSubmit={enviar} className="flex max-w-3xl flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label="Nova versão da regra de split">
        <div className="grid gap-4 tablet:grid-cols-2">
          <Campo tamanho="admin" rotulo="Número da versão" name="versao" inputMode="numeric" defaultValue={String(proximaVersao)} ajuda="Só dígitos. Cada versão vale para vendas a partir da data de início." erro={erros.versao} obrigatorio />
          <Campo
            tamanho="admin"
            rotulo="Valor por mês contratado da FloxHub (R$)"
            name="valor"
            inputMode="decimal"
            defaultValue={atual ? textoDeCentavos(atual.valorMesFloxhubCentavos) : '45,00'}
            erro={erros.valor}
            obrigatorio
            onChange={(e) => {
              const v = centavosDoTexto(e.target.value);
              setPrevia(v && v > 0 ? { mensal: v, trimestral: v * 3, anual: v * 12 } : null);
            }}
          />
          <Campo tamanho="admin" rotulo="Início da vigência" name="vigencia" type="date" min={amanha} defaultValue={somarDias(dataCivil(), 30)} erro={erros.vigencia} obrigatorio />
          <Seletor tamanho="admin" rotulo="Quem arca com as tarifas" opcoes={(Object.keys(ROTULO_MODALIDADE) as ModalidadeTarifas[]).filter((m) => m !== 'por_tipo').map((valor) => ({ valor, texto: ROTULO_MODALIDADE[valor] }))} value={modalidade} onChange={(e) => setModalidade(e.target.value as ModalidadeTarifas)} />
          {modalidade === 'unica' && <Seletor tamanho="admin" rotulo="Empresa" name="responsavel" opcoes={RESPONSAVEIS.slice(0, 2)} defaultValue="casa365" />}
          {(modalidade === 'rateio' || modalidade === 'por_forma') && <Campo tamanho="admin" rotulo="Parte da FloxHub no rateio (%)" name="rateio" inputMode="decimal" defaultValue="50" erro={erros.tarifas} />}
          {modalidade === 'por_forma' && (
            <>
              <Seletor tamanho="admin" rotulo="Tarifa do PIX" name="pix" opcoes={RESPONSAVEIS} defaultValue="a_definir" />
              <Seletor tamanho="admin" rotulo="Tarifa do cartão" name="cartao" opcoes={RESPONSAVEIS} defaultValue="a_definir" />
            </>
          )}
          <Campo tamanho="admin" rotulo="Imposto da 365 sobre o bruto (%)" name="imposto" inputMode="decimal" defaultValue="6" erro={erros.parametros} ajuda="Descontado só da parte do 365, além dos tributos da nota fiscal." />
          <Campo tamanho="admin" rotulo="Reserva para reembolso (dias)" name="reserva" inputMode="numeric" defaultValue="7" ajuda="O repasse só fica sacável depois deste prazo, contado da compra." />
        </div>
        <Interruptor tamanho="admin" rotulo="Emitir nota fiscal automaticamente" descricao="Desligado, a nota só é emitida quando o assinante pedir." ligado={emitirNf} aoMudar={setEmitirNf} />
        <div className="rounded-medio border border-borda bg-fundo-secundario p-4 text-admin-legenda text-texto-secundario">
          <p className="font-semibold text-texto">Tarifas do Asaas registradas nesta versão</p>
          <p>
            PIX {formatarMoeda(TARIFAS_ASAAS.pix.fixoReais * 100)} · cartão {formatarMoeda(TARIFAS_ASAAS.cartaoCredito.operacaoReais * 100)} +{' '}
            {(TARIFAS_ASAAS.cartaoCredito.percentualBp['1'] / 100).toLocaleString('pt-BR')}% à vista · nota fiscal {formatarMoeda(TARIFAS_ASAAS.notaFiscal.fixoReais * 100)} · transferência PIX{' '}
            {formatarMoeda(TARIFAS_ASAAS.transferencia.pixReais * 100)}. A tabela é sincronizada do endpoint de taxas da conta.
          </p>
        </div>
        <AreaTexto tamanho="admin" rotulo="Motivo e observações autorizadas" name="observacao" erro={erros.observacao} obrigatorio />
        <section aria-labelledby="sec-previa-regra" className="rounded-medio border border-borda p-4">
          <h2 id="sec-previa-regra" className="text-admin-corpo font-semibold">
            Simulação da remuneração
          </h2>
          <p className="text-admin-corpo">
            {previa
              ? `Mensal: ${formatarMoeda(previa.mensal)}. Trimestral: ${formatarMoeda(previa.trimestral)}. Anual: ${formatarMoeda(previa.anual)}. Valores brutos, antes de tarifas.`
              : 'Altere o valor por mês para ver a remuneração em planos de 1, 3 e 12 meses.'}
          </p>
          <p className="text-admin-legenda text-texto-secundario">Para testar parcelamento, desconto e tarifas, use o simulador de split.</p>
        </section>
        {erros.geral && <Alerta tom="erro" titulo={erros.geral} />}
        <div>
          <Botao type="submit" tamanho="admin">
            Programar nova versão
          </Botao>
        </div>
      </form>
    </>
  );
}

/* ---------- C12 · Pagamentos (configuração prevista do provedor) ---------- */

export function PagamentosIntegracao() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterGateway(operador), [operador]);
  const credenciais = useConsulta(() => obterIntegracoes(operador), [operador]);
  const [rascunho, setRascunho] = useState<Pick<ConfiguracaoGateway, 'provedorEmAvaliacao' | 'capacidades'> | null>(null);
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível carregar a configuração" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando />;
  const { config, historico } = consulta.dados;
  const atual = rascunho ?? config;
  const editar = permitido('integracoes', 'editar');
  const servicosGateway = (credenciais.dados ?? []).filter((s) => s.chave === 'asaas' || s.chave === 'mercado_pago');
  const servicoDoProvedor = servicosGateway.find((s) => s.chave === atual.provedorEmAvaliacao);
  const situacaoProvedor = !servicoDoProvedor
    ? 'Provedor não definido'
    : servicoDoProvedor.campos.some((c) => c.origem === 'banco')
      ? 'Credenciais no cofre'
      : servicoDoProvedor.campos.some((c) => c.origem === 'ambiente')
        ? 'Credenciais no servidor'
        : 'Não conectada';
  const situacaoDoItem = (item: string): string => {
    if (item === 'Provedor') return atual.provedorEmAvaliacao === 'nao_definido' ? 'não definido' : ROTULO_PROVEDOR[atual.provedorEmAvaliacao];
    if (item === 'Webhooks') return servidorUrl ? 'endereço disponível' : 'endereço a definir';
    return 'não configurado';
  };
  const mudar = (chave: CapacidadeGateway, mudanca: Partial<{ situacao: SituacaoVerificacao; observacao: string }>) =>
    setRascunho({ ...atual, capacidades: { ...atual.capacidades, [chave]: { ...(atual.capacidades[chave] ?? { situacao: 'a_verificar' as const, observacao: '' }), ...mudanca } } });

  const salvar = async () => {
    setErro(null);
    try {
      const salvo = await salvarGateway(operador, atual, motivo);
      mostrar({ tom: 'sucesso', mensagem: 'Verificação registrada. Nenhum serviço foi conectado.' });
      // Mantém o que o servidor confirmou na tela; o histórico recarrega abaixo.
      setRascunho(salvo);
      setMotivo('');
      consulta.recarregar();
    } catch (x) {
      setErro(mensagemDeErro(x));
    }
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Pagamentos" descricao="Configuração do provedor de pagamento: credenciais cifradas no banco, webhook do gateway e capacidades a confirmar antes da integração." />
      <Alerta tom="informacao" titulo="Credenciais gerenciadas nesta tela" className="mb-6">
        As chaves do Asaas e do Mercado Pago ficam cifradas no banco e nunca voltam para o navegador. Trocar uma credencial não exige nova publicação. O teste de conexão só consulta o provedor, sem movimentar dinheiro.
      </Alerta>
      <div className="flex flex-col gap-8">
        <section aria-labelledby="sec-gw-situacao" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-gw-situacao" titulo="Situação" descricao={config.atualizadoEm ? `Atualizado em ${formatarDataHora(config.atualizadoEm)} por ${config.atualizadoPor}.` : 'Nenhuma verificação registrada ainda. As capacidades começam "a verificar".'} />
          <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
            <Seletor
              tamanho="admin"
              rotulo="Provedor em avaliação"
              opcoes={(Object.keys(ROTULO_PROVEDOR) as Array<keyof typeof ROTULO_PROVEDOR>).map((valor) => ({ valor, texto: ROTULO_PROVEDOR[valor] }))}
              value={atual.provedorEmAvaliacao}
              disabled={!editar}
              onChange={(e) => setRascunho({ ...atual, provedorEmAvaliacao: e.target.value as ConfiguracaoGateway['provedorEmAvaliacao'] })}
            />
            <div className="rounded-medio border border-borda p-4">
              <p className="text-admin-legenda text-texto-secundario">Ambiente</p>
              <p className="text-admin-corpo font-semibold">Definido pela credencial (Sandbox por padrão)</p>
            </div>
            <div className="rounded-medio border border-borda p-4">
              <p className="text-admin-legenda text-texto-secundario">Situação da integração</p>
              <p className="text-admin-corpo font-semibold">{situacaoProvedor}</p>
            </div>
          </div>
          <p className="text-admin-corpo">
            Referência oficial do Asaas:{' '}
            <a href={URL_DOCUMENTACAO_ASAAS} target="_blank" rel="noreferrer noopener" className={`${linkTexto} inline-flex items-center gap-1`}>
              documentação do Asaas
              <ExternalLink aria-hidden className="size-4" />
              <span className="sr-only">(abre em nova aba)</span>
            </a>
          </p>
        </section>
        {credenciais.situacao === 'erro' ? (
          <Alerta tom="erro" titulo="Não foi possível carregar as credenciais do provedor">
            {mensagemDeErro(credenciais.erro)}
          </Alerta>
        ) : !credenciais.dados ? (
          <Carregando />
        ) : (
          <EditorCredenciais servicos={servicosGateway} operador={operador} aoAlterar={credenciais.recarregar} />
        )}
        <section aria-labelledby="sec-gw-itens" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-gw-itens" titulo="O que será configurado na segunda fase" />
          <ul className="grid gap-2 tablet:grid-cols-2 notebook:grid-cols-3">
            {ITENS_CONFIGURACAO_GATEWAY.map((i) => (
              <li key={i} className="rounded-medio border border-borda p-3 text-admin-corpo">
                {`${i}: ${situacaoDoItem(i)}`}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="sec-gw-capacidades" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-gw-capacidades" titulo="Capacidades a confirmar antes da integração" descricao="Registre o que foi confirmado na documentação do provedor. Nada aqui ativa um serviço." />
          <ul className="flex flex-col gap-3">
            {CAPACIDADES_GATEWAY.map((c) => {
              const capacidade = atual.capacidades[c.chave] ?? { situacao: 'a_verificar' as const, observacao: '' };
              return (
                <li key={c.chave} className="grid gap-3 rounded-medio border border-borda bg-superficie p-4 notebook:grid-cols-[1fr_16rem]">
                  <div>
                    <p className="text-admin-corpo font-semibold">{c.nome}</p>
                    <p className="text-admin-corpo text-texto-secundario">{c.pergunta}</p>
                    {editar ? (
                      <Campo tamanho="admin" rotulo={`Observação sobre ${c.nome.toLowerCase()}`} value={capacidade.observacao} onChange={(e) => mudar(c.chave, { observacao: e.target.value })} className="mt-2" />
                    ) : (
                      capacidade.observacao && <p className="mt-2 text-admin-corpo">{capacidade.observacao}</p>
                    )}
                  </div>
                  <Seletor
                    tamanho="admin"
                    rotulo="Situação"
                    opcoes={(Object.keys(ROTULO_VERIFICACAO) as SituacaoVerificacao[]).map((valor) => ({ valor, texto: ROTULO_VERIFICACAO[valor] }))}
                    value={capacidade.situacao}
                    disabled={!editar}
                    onChange={(e) => mudar(c.chave, { situacao: e.target.value as SituacaoVerificacao })}
                  />
                </li>
              );
            })}
          </ul>
          {editar && (
            <div className="flex max-w-2xl flex-col gap-3">
              <AreaTexto tamanho="admin" rotulo="O que foi verificado e onde" value={motivo} onChange={(e) => setMotivo(e.target.value)} obrigatorio />
              {rascunho && <p className="text-admin-corpo text-texto-secundario">Alteração ainda não registrada.</p>}
              {erro && <Alerta tom="erro" titulo={erro} />}
              <div className="flex flex-wrap gap-3">
                <Botao tamanho="admin" onClick={salvar} disabled={!rascunho}>
                  Registrar verificação
                </Botao>
                {rascunho && (
                  <Botao tamanho="admin" variante="secundario" onClick={() => setRascunho(null)}>
                    Descartar alterações
                  </Botao>
                )}
              </div>
            </div>
          )}
        </section>
        <section aria-labelledby="sec-gw-hist" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-gw-hist" titulo="Histórico" descricao="Somente inserção." />
          <Tabela
            legenda="Histórico da configuração"
            colunas={[
              { chave: 'em', titulo: 'Quando', render: (h) => formatarDataHora(h.em) },
              { chave: 'detalhe', titulo: 'O que foi registrado', cabecalhoLinha: true, render: (h) => h.detalhe },
              { chave: 'por', titulo: 'Responsável', render: (h) => h.por },
            ]}
            itens={historico}
            chaveItem={(h) => h.id}
            vazio={<EstadoVazio titulo="Nenhuma verificação registrada" />}
          />
        </section>
      </div>
    </>
  );
}

export const beneficiarioDoEndereco = (id: string): BeneficiarioChave | null => (id === 'floxhub' || id === 'casa365' ? id : null);
export { NOME_BENEFICIARIO };
