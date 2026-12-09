/**
 * Sessão de suporte do ADM Master (PROMPT 14, seções 10 a 14): abrir com motivo (C31), ver as
 * telas reais como a conta atendida, num quadro somente para leitura (C32), e encerrar. Não pede
 * senha, não grava nada em nome da pessoa e fica registrada na Central de Logs e Auditoria.
 */
import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, Square } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { encerrarSessaoSuporte, enderecoDaSessao, iniciarSessaoSuporte, listarSessoesSuporte, obterSessaoSuporte } from '@/services/sessaoSuporte';
import { listarChamadosAdmin } from '@/services/suporte';
import type { SessaoSuporte } from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { formatarDataHora } from '@/utils/formatacao';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

/** Formulário curto dentro das prévias de C31: motivo obrigatório e chamado opcional. */
export function AbrirSessaoSuporte({ tipo, alvoId, rotulo }: { tipo: SessaoSuporte['alvo']['tipo']; alvoId: string; rotulo: string }) {
  const operador = useOperador();
  const navegar = useNavigate();
  const chamados = useConsulta(() => (tipo === 'assinante' ? listarChamadosAdmin(operador, { assinanteId: alvoId }) : Promise.resolve(null)), [operador, tipo, alvoId]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const abrir = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErro(null);
    setEnviando(true);
    try {
      const s = await iniciarSessaoSuporte(operador, { tipo, alvoId, motivo: String(f.get('motivo') ?? ''), chamadoId: String(f.get('chamado') ?? '') || null });
      navegar(`/master/suporte/sessao/${s.id}`);
    } catch (x) {
      setErro(x instanceof ErroEditorial ? (x.faltas[0]?.texto ?? mensagemDeErro(x)) : mensagemDeErro(x));
      setEnviando(false);
    }
  };
  return (
    <form onSubmit={abrir} className="flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label={`Abrir sessão de suporte como ${rotulo}`} noValidate>
      <p className="text-admin-corpo font-semibold">Abrir as telas reais em sessão de suporte</p>
      <p className="text-admin-corpo text-texto-secundario">Somente leitura. Nada é gravado em nome da conta, conteúdos privados não aparecem e a sessão fica registrada com o motivo.</p>
      <AreaTexto tamanho="admin" rotulo="Motivo da sessão" name="motivo" erro={erro ?? undefined} obrigatorio />
      {tipo === 'assinante' && (
        <Seletor tamanho="admin" rotulo="Chamado relacionado" name="chamado" defaultValue="" opcoes={[{ valor: '', texto: 'Nenhum' }, ...(chamados.dados?.linhas ?? []).map((l) => ({ valor: l.chamado.id, texto: `${l.chamado.numero} · ${l.chamado.assunto}` }))]} />
      )}
      <div>
        <Botao type="submit" tamanho="admin" icone={Eye} carregando={enviando}>
          Abrir sessão de suporte
        </Botao>
      </div>
    </form>
  );
}

/** Sessões recentes, com quem atendeu, quem foi visto e quando encerrou. */
export function SessoesRecentes() {
  const operador = useOperador();
  const consulta = useConsulta(() => listarSessoesSuporte(operador), [operador]);
  return (
    <section aria-labelledby="sec-sessoes" className="flex flex-col gap-3">
      <CabecalhoSecao variante="admin" id="sec-sessoes" titulo="Sessões de suporte" descricao={`Encerram ao clicar em Encerrar ou depois de 4 horas. Cada uma tem início e fim na auditoria.`} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as sessões" aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Sessões de suporte"
          carregando={consulta.situacao === 'carregando'}
          colunas={[
            { chave: 'em', titulo: 'Início', cabecalhoLinha: true, render: (s) => (s.vigente ? <Link to={`/master/suporte/sessao/${s.id}`} className={link}>{formatarDataHora(s.iniciadaEm)}</Link> : formatarDataHora(s.iniciadaEm)) },
            { chave: 'alvo', titulo: 'Conta vista', render: (s) => `${s.alvo.tipo === 'assinante' ? 'Assinante' : 'Administrador 365'} ${s.alvo.rotulo}` },
            { chave: 'motivo', titulo: 'Motivo', render: (s) => s.motivo },
            { chave: 'quem', titulo: 'Responsável', render: (s) => s.responsavel.nome },
            { chave: 'sit', titulo: 'Situação', render: (s) => <SeloStatus tom={s.vigente ? 'informacao' : 'neutro'} tamanho="admin">{s.vigente ? 'Aberta' : `Encerrada${s.encerradaEm ? ` em ${formatarDataHora(s.encerradaEm)}` : ''}`}</SeloStatus> },
            { chave: 'aud', titulo: 'Auditoria', render: (s) => <Link to={`/master/auditoria?correlacao=${encodeURIComponent(s.id)}`} className={link} aria-label={`Ver registros da sessão de ${formatarDataHora(s.iniciadaEm)}`}>Ver registros</Link> },
          ]}
          itens={consulta.dados ?? []}
          chaveItem={(s) => s.id}
          vazio={<EstadoVazio titulo="Nenhuma sessão de suporte ainda" descricao="Escolha uma conta acima e abra uma sessão com o motivo." />}
        />
      )}
    </section>
  );
}

const TELAS_ASSINANTE: Array<[string, string]> = [
  ['/app/hoje', 'Hoje'],
  ['/app/explorar', 'Explorar'],
  ['/app/escola', 'Escola da Vida'],
  ['/app/travessias', 'Travessias'],
  ['/app/diario', 'Meu Diário (privado)'],
  ['/app/planner', 'Meu Planner (privado)'],
  ['/app/avisos', 'Avisos'],
  ['/app/perfil', 'Meu Perfil'],
  ['/app/perfil/assinatura', 'Minha assinatura'],
  ['/app/perfil/pagamentos', 'Meus pagamentos'],
];
const TELAS_ADMIN: Array<[string, string]> = [
  ['/admin', 'Painel'],
  ['/admin/assinantes', 'Todos os assinantes'],
  ['/admin/conteudos', 'Central editorial'],
  ['/admin/financeiro', 'Central financeira'],
  ['/admin/suporte', 'Central de suporte'],
  ['/admin/relatorios', 'Relatórios'],
];
const LARGURAS = { celular: 'max-w-sm', tablet: 'max-w-3xl', computador: 'max-w-none' } as const;
type Largura = keyof typeof LARGURAS;

/* ---------- C32 · Sessão de suporte ---------- */

export function SessaoSuporteMaster() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterSessaoSuporte(operador, id), [operador, id]);
  const [caminho, setCaminho] = useState<string | null>(null);
  const [largura, setLargura] = useState<Largura>('celular');
  const [encerrando, setEncerrando] = useState(false);
  const voltar = (
    <BotaoLink to="/master/suporte" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Central de suporte técnico
    </BotaoLink>
  );
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir a sessão" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  const s = consulta.dados;
  if (!s) return <CabecalhoPagina variante="admin" titulo="Sessão não encontrada" descricao="Confira o endereço ou abra uma nova sessão." antes={voltar} />;
  const telas = s.alvo.tipo === 'assinante' ? TELAS_ASSINANTE : TELAS_ADMIN;
  const atual = caminho ?? telas[0]?.[0] ?? '/app/hoje';
  const quem = `${s.alvo.tipo === 'assinante' ? 'assinante' : 'administrador 365'} ${s.alvo.rotulo}`;

  const encerrar = async () => {
    setEncerrando(true);
    try {
      await encerrarSessaoSuporte(operador, s.id);
      mostrar({ tom: 'sucesso', mensagem: 'Sessão de suporte encerrada e registrada na auditoria.' });
      navegar('/master/suporte');
    } catch (x) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(x) });
      setEncerrando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        sobretitulo="Sessão de suporte, somente leitura"
        titulo={`Vendo como ${quem}`}
        descricao={`Aberta em ${formatarDataHora(s.iniciadaEm)} por ${s.responsavel.nome}. Motivo: ${s.motivo}${s.chamadoId ? `. Chamado relacionado: ${s.chamadoId}` : ''}.`}
        antes={voltar}
        acoes={
          s.vigente ? (
            <Botao tamanho="admin" variante="critico" icone={Square} onClick={() => void encerrar()} carregando={encerrando}>
              Encerrar e voltar ao ADM Master
            </Botao>
          ) : undefined
        }
      />
      {!s.vigente ? (
        <Alerta tom="informacao" titulo="Sessão encerrada">
          {`Esta sessão foi encerrada${s.encerradaEm ? ` em ${formatarDataHora(s.encerradaEm)}` : ' pelo prazo de 4 horas'}. `}
          <Link to={`/master/auditoria?correlacao=${encodeURIComponent(s.id)}`} className={link}>
            Ver os registros da sessão
          </Link>
        </Alerta>
      ) : (
        <div className="flex flex-col gap-4">
          <Alerta tom="informacao" titulo="As telas abaixo são as reais">
            Botões aparecem como a pessoa vê, mas nada é executado nem gravado. Diário, registros emocionais, gratidão, metas, tarefas, senhas e dados de cartão não aparecem. Correções são feitas pelos módulos administrativos.
          </Alerta>
          <div className="grid gap-4 tablet:grid-cols-2">
            <Seletor tamanho="admin" rotulo="Tela" value={atual} onChange={(e) => setCaminho(e.target.value)} opcoes={telas.map(([valor, texto]) => ({ valor, texto }))} />
            <Seletor tamanho="admin" rotulo="Largura da visualização" value={largura} onChange={(e) => setLargura(e.target.value as Largura)} opcoes={[{ valor: 'celular', texto: 'Celular' }, { valor: 'tablet', texto: 'Tablet' }, { valor: 'computador', texto: 'Computador' }]} />
          </div>
          <div className={`mx-auto w-full ${LARGURAS[largura]} overflow-hidden rounded-grande border-2 border-destaque bg-fundo`}>
            <iframe key={`${atual}:${largura}`} src={enderecoDaSessao(s, atual)} title={`Tela real como ${quem}, somente leitura`} className="block h-dvh w-full border-0" />
          </div>
        </div>
      )}
    </>
  );
}
