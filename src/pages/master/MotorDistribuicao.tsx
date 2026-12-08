/**
 * C22 Motor de distribuição (PROMPT 11, seções 2, 6 e 22). Configuração versionada do motor e
 * diagnóstico por número do assinante: só referências técnicas, nunca diário, humor ou o texto
 * das mensagens. Cada mudança gera versão nova; decisões passadas não são recalculadas.
 */
import { useState, type FormEvent } from 'react';
import { Search, Settings2 } from 'lucide-react';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { ROTULO_CANAL } from '@/config/gatilhos';
import { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { diagnosticarDistribuicao, obterConfiguracaoMotor, salvarConfiguracaoMotor, type DiagnosticoDistribuicao } from '@/services/distribuicao';
import { diagnosticarComunicacoes } from '@/services/relacionamento';
import type { ModoDistribuicao, OrdemReutilizacao } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { ROTULO_MODO, ROTULO_ORDEM, ROTULO_REGRA, ROTULO_SITUACAO_DISTRIBUICAO } from '@/utils/distribuicao';
import { formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';
import { ROTULO_STATUS_EXECUCAO, TOM_STATUS_EXECUCAO } from '@/utils/relacionamento';

export function MotorDistribuicao() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterConfiguracaoMotor(operador), [operador]);
  const versoes = consulta.dados ?? [];
  const atual = versoes[0];

  return (
    <>
      <CabecalhoPagina variante="admin" icone={Settings2} titulo="Motor de distribuição" descricao="Como o áudio do dia é escolhido para cada pessoa, e o diagnóstico de uma conta. Mudanças valem para os próximos dias; o que já foi entregue não muda." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível abrir a configuração" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !atual ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-12">
          <FormularioMotor
            key={atual.versao}
            atual={atual}
            podeEditar={permitido('config_distribuicao', 'editar')}
            aoSalvar={async (p) => {
              const nova = await salvarConfiguracaoMotor(operador, p);
              mostrar({ tom: 'sucesso', mensagem: `Versão ${nova.versao} em vigor.` });
              consulta.recarregar();
            }}
          />
          <section aria-labelledby="titulo-versoes-motor" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-versoes-motor" titulo="Versões" descricao="Cada entrega guarda a versão usada na escolha." />
            <Tabela
              legenda="Versões da configuração"
              colunas={[
                { chave: 'versao', titulo: 'Versão', cabecalhoLinha: true, render: (v) => (v.versao === atual.versao ? `${v.versao} (em vigor)` : String(v.versao)) },
                { chave: 'modo', titulo: 'Modo', render: (v) => ROTULO_MODO[v.modo] },
                { chave: 'ordem', titulo: 'Reutilização', render: (v) => ROTULO_ORDEM[v.ordem] },
                { chave: 'alerta', titulo: 'Alerta', render: (v) => `menos de ${v.alertaDias} inéditos` },
                { chave: 'horizonte', titulo: 'Horizonte', render: (v) => `${v.horizonteDias} dias` },
                { chave: 'quem', titulo: 'Alterada', render: (v) => `${v.alteradaEm ? formatarDataHora(v.alteradaEm) : ''} ${v.alteradaPor}`.trim() },
                { chave: 'motivo', titulo: 'Motivo', render: (v) => v.motivo ?? 'Configuração inicial' },
              ]}
              itens={versoes}
              chaveItem={(v) => String(v.versao)}
              vazio={null}
            />
          </section>
          <Diagnostico />
        </div>
      )}
    </>
  );
}

type Configuracao = Awaited<ReturnType<typeof obterConfiguracaoMotor>>[number];

function FormularioMotor({ atual, podeEditar, aoSalvar }: { atual: Configuracao; podeEditar: boolean; aoSalvar: (p: { modo: ModoDistribuicao; ordem: OrdemReutilizacao; alertaDias: number; horizonteDias: number; motivo: string }) => Promise<void> }) {
  const [modo, setModo] = useState(atual.modo);
  const [ordem, setOrdem] = useState(atual.ordem);
  const [alerta, setAlerta] = useState(atual.alertaDias);
  const [horizonte, setHorizonte] = useState(atual.horizonteDias);
  const [motivo, setMotivo] = useState('');
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const erros = {
    alerta: !Number.isInteger(alerta) || alerta < 1 || alerta > 90 ? 'Use um número de 1 a 90.' : undefined,
    horizonte: !Number.isInteger(horizonte) || horizonte < 7 || horizonte > 90 ? 'Use um número de 7 a 90.' : undefined,
    motivo: motivo.trim().length < 10 ? 'Explique a mudança em pelo menos 10 caracteres.' : undefined,
  };
  const igual = modo === atual.modo && ordem === atual.ordem && alerta === atual.alertaDias && horizonte === atual.horizonteDias;
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setTentou(true);
    setErro(null);
    if (igual) return setErro('Nada mudou em relação à versão em vigor.');
    if (erros.alerta || erros.horizonte || erros.motivo) return;
    setSalvando(true);
    try {
      await aoSalvar({ modo, ordem, alertaDias: alerta, horizonteDias: horizonte, motivo });
    } catch (x) {
      setErro(mensagemDeErro(x));
    } finally {
      setSalvando(false);
    }
  };
  return (
    <section aria-labelledby="titulo-config-motor" className="flex flex-col gap-4">
      <CabecalhoSecao id="titulo-config-motor" titulo={`Configuração em vigor: versão ${atual.versao}`} />
      <form onSubmit={(e) => void salvar(e)} className="flex flex-col gap-4" noValidate>
        <fieldset disabled={!podeEditar} className="flex min-w-0 flex-col gap-4">
          <legend className="sr-only">Configuração do motor</legend>
          <GrupoOpcoes
            tamanho="admin"
            legenda="Modo"
            nome="modo"
            valor={modo}
            aoMudar={(v) => setModo(v as ModoDistribuicao)}
            opcoes={(Object.keys(ROTULO_MODO) as ModoDistribuicao[]).map((m) => ({ valor: m, texto: ROTULO_MODO[m], descricao: m === 'hibrido' ? 'Datas específicas e calendário primeiro; depois sazonais e o acervo inédito de cada pessoa.' : m === 'calendario' ? 'Só o que a equipe programou. Dias sem programação ficam sem áudio.' : 'Ignora o calendário; datas específicas continuam valendo.' }))}
          />
          <GrupoOpcoes tamanho="admin" legenda="Ordem do acervo inédito" nome="ordem" valor={ordem} aoMudar={(v) => setOrdem(v as OrdemReutilizacao)} opcoes={(Object.keys(ROTULO_ORDEM) as OrdemReutilizacao[]).map((o) => ({ valor: o, texto: ROTULO_ORDEM[o], descricao: o === 'variado' ? 'Cada pessoa tem uma ordem estável e diferente das outras.' : 'Todas seguem a ordem de publicação.' }))} />
          <div className="grid gap-3 tablet:grid-cols-2">
            <Campo tamanho="admin" rotulo="Alerta de acervo (inéditos)" type="number" min={1} max={90} value={alerta} onChange={(e) => setAlerta(Number(e.target.value))} erro={tentou ? erros.alerta : undefined} ajuda="Abaixo disso, a pessoa aparece como perto de esgotar." />
            <Campo tamanho="admin" rotulo="Horizonte de cobertura (dias)" type="number" min={7} max={90} value={horizonte} onChange={(e) => setHorizonte(Number(e.target.value))} erro={tentou ? erros.horizonte : undefined} ajuda="Base da necessidade estimada de produção." />
          </div>
          <AreaTexto tamanho="admin" rotulo="Motivo da mudança" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={300} erro={tentou ? erros.motivo : undefined} obrigatorio />
        </fieldset>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
        {podeEditar && (
          <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando" className="self-start">
            Salvar nova versão
          </Botao>
        )}
      </form>
    </section>
  );
}

function Diagnostico() {
  const operador = useOperador();
  const [numero, setNumero] = useState('');
  const [resultado, setResultado] = useState<{ d: DiagnosticoDistribuicao; comunicacoes: Awaited<ReturnType<typeof diagnosticarComunicacoes>> } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    setBuscando(true);
    setErro(null);
    try {
      const d = await diagnosticarDistribuicao(operador, numero);
      setResultado({ d, comunicacoes: await diagnosticarComunicacoes(operador, d.pessoa.assinanteId) });
    } catch (x) {
      setResultado(null);
      setErro(mensagemDeErro(x));
    } finally {
      setBuscando(false);
    }
  };
  const r = resultado?.d;
  return (
    <section aria-labelledby="titulo-diagnostico" className="flex flex-col gap-4">
      <CabecalhoSecao id="titulo-diagnostico" titulo="Diagnóstico de uma conta" descricao="Por que um áudio saiu ou não saiu, e o que aconteceu com as comunicações. Só referências: sem nome, diário, humor ou texto de mensagens." />
      <form onSubmit={(e) => void buscar(e)} className="flex flex-wrap items-end gap-3">
        <Campo tamanho="admin" rotulo="Número do assinante" value={numero} onChange={(e) => setNumero(e.target.value)} maxLength={14} placeholder="365-12345678" erro={erro ?? undefined} />
        <Botao type="submit" tamanho="admin" icone={Search} carregando={buscando} textoCarregando="Buscando">
          Diagnosticar
        </Botao>
      </form>
      {r && resultado && (
        <div className="flex flex-col gap-6" aria-live="polite">
          <dl className="grid gap-3 rounded-grande border border-borda bg-card p-4 text-admin-corpo tablet:grid-cols-2 notebook:grid-cols-4">
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Conta</dt>
              <dd className="font-semibold">{r.pessoa.numero}, {r.pessoa.plano}</dd>
            </div>
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Acesso hoje</dt>
              <dd>{r.pessoa.comAcessoHoje ? 'Sim' : 'Não: o motor não entrega áudio'}</dd>
            </div>
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Inéditos elegíveis hoje</dt>
              <dd>{formatarNumero(r.ineditosHoje)}</dd>
            </div>
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Hoje</dt>
              <dd>
                {r.decisaoHoje.conteudo ?? 'Sem conteúdo elegível'} ({ROTULO_REGRA[r.decisaoHoje.regra].toLowerCase()}){r.decisaoHoje.registrada ? ', já registrado' : ', ainda não registrado'}
              </dd>
            </div>
          </dl>
          <Tabela
            legenda="Distribuições da conta"
            colunas={[
              { chave: 'data', titulo: 'Data', cabecalhoLinha: true, render: (x) => formatarDataCivil(x.data) },
              { chave: 'conteudo', titulo: 'Conteúdo', render: (x) => x.conteudo ?? 'Nenhum' },
              { chave: 'regra', titulo: 'Regra', render: (x) => ROTULO_REGRA[x.regra] },
              { chave: 'situacao', titulo: 'Situação', render: (x) => ROTULO_SITUACAO_DISTRIBUICAO[x.situacao] },
              { chave: 'origem', titulo: 'Origem', render: (x) => x.origem },
              { chave: 'versao', titulo: 'Configuração', render: (x) => (x.configuracaoVersao ? `Versão ${x.configuracaoVersao}` : 'Anterior às versões') },
            ]}
            itens={r.distribuicoes}
            chaveItem={(x) => x.data}
            vazio={<p className="text-admin-corpo text-texto-secundario">Nenhuma distribuição registrada.</p>}
          />
          <Tabela
            legenda="Comunicações da conta"
            colunas={[
              { chave: 'quando', titulo: 'Programada para', cabecalhoLinha: true, render: (x) => formatarDataHora(x.programadaPara) },
              { chave: 'automacao', titulo: 'Automação', render: (x) => `${x.automacao} (${x.gatilho})` },
              { chave: 'canal', titulo: 'Canal', render: (x) => ROTULO_CANAL[x.canal] },
              { chave: 'status', titulo: 'Situação', render: (x) => <SeloStatus tom={TOM_STATUS_EXECUCAO[x.status]} tamanho="admin">{ROTULO_STATUS_EXECUCAO[x.status]}</SeloStatus> },
              { chave: 'motivo', titulo: 'Motivo', render: (x) => [x.motivo, x.tentativas > 1 ? `${x.tentativas} tentativas` : null].filter(Boolean).join('. ') },
            ]}
            itens={resultado.comunicacoes}
            chaveItem={(x) => x.id}
            vazio={<p className="text-admin-corpo text-texto-secundario">Nenhuma comunicação na fila para esta conta.</p>}
          />
        </div>
      )}
    </section>
  );
}
