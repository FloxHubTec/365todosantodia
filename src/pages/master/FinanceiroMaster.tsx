/**
 * ADM Master (PROMPT 13): C14 · Beneficiários, C15 · Beneficiário, C16 · Regras de split e
 * C17 · Nova versão de regra. A configuração do provedor (C12) fica em /master/integracoes.
 * Toda alteração tem motivo e fica no histórico.
 */
import { useState, type FormEvent } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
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
import { TARIFAS_ASAAS } from '@/config/financeiro';
import {
  NOME_BENEFICIARIO,
  ROTULO_MODALIDADE,
  ROTULO_RESPONSAVEL,
  ROTULO_SITUACAO_REGRA,
  ROTULO_STATUS_CADASTRAL,
} from '@/config/split';
import { useOperador } from '@/features/administracao/comum';
import { centavosDoTexto, linkTexto, Selo, textoDeCentavos } from '@/features/financeiro/comum';
import { AvisoSplit } from '@/features/financeiro/split';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { alterarBeneficiario, beneficiariosFaltando, criarBeneficiario, criarRegra, listarBeneficiarios, listarRegras, obterBeneficiario } from '@/services/split';
import type { BeneficiarioChave, ModalidadeTarifas, ResponsavelTarifa, StatusCadastral } from '@/types';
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
          custoNotaFiscalCentavos: centavosDoTexto(texto('notaFiscal')) ?? -1,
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
          <Campo tamanho="admin" rotulo="Custo da nota fiscal por venda (R$)" name="notaFiscal" inputMode="decimal" defaultValue={textoDeCentavos(atual?.parametros?.custoNotaFiscalCentavos ?? 0)} ajuda="Valor que o Asaas cobra por nota emitida. Aparece no fechamento da Stella Domus." />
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

export const beneficiarioDoEndereco = (id: string): BeneficiarioChave | null => (id === 'floxhub' || id === 'casa365' ? id : null);
export { NOME_BENEFICIARIO };
