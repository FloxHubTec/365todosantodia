/**
 * A82 a A84 · Pedidos de ajuda com o aplicativo (PROMPT 09, seção 31). A pessoa conta o problema,
 * acompanha a resposta da equipe e reabre se precisar. É suporte técnico, nunca acolhimento:
 * quem precisa de cuidado é levado ao "Preciso de uma Pausa". Nada sai por e-mail ou WhatsApp.
 */
import { useState, type FormEvent } from 'react';
import { ChevronRight, LifeBuoy, MessageSquarePlus, RotateCcw, Send } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { useConsulta } from '@/hooks/useConsulta';
import { abrirPedidoDeAjuda, listarMeusPedidos, obterMeuPedido, responderPedido } from '@/services/suporte';
import type { CategoriaChamado, Chamado, InteracaoChamado } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarDataHora } from '@/utils/formatacao';
import { CATEGORIA_CHAMADO, STATUS_CHAMADO, STATUS_CHAMADO_ASSINANTE } from '@/utils/suporte';

const OPCOES_CATEGORIA = (Object.keys(CATEGORIA_CHAMADO) as CategoriaChamado[]).map((c) => ({ valor: c, texto: CATEGORIA_CHAMADO[c] }));

function SeloPedido({ status }: { status: Chamado['status'] }) {
  return <SeloStatus tom={STATUS_CHAMADO[status].tom}>{STATUS_CHAMADO_ASSINANTE[status]}</SeloStatus>;
}

function NaoEPausa() {
  return (
    <Alerta tom="informacao" titulo="Este espaço é para dúvidas e problemas com o aplicativo">
      Se você está passando por um momento difícil, o{' '}
      <Link to="/app/pausa" className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
        Preciso de uma Pausa
      </Link>{' '}
      oferece conteúdos de acolhimento. Este pedido não é atendimento psicológico.
    </Alerta>
  );
}

/** A82 · Novo pedido de ajuda. */
export function NovoPedidoAjuda() {
  const { sessao, titularId } = useSessao();
  const { estado } = useConexao();
  const navegar = useNavigate();
  const [assunto, setAssunto] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<CategoriaChamado | ''>('');
  const [enviarContexto, setEnviarContexto] = useState(false);
  const [erros, setErros] = useState<{ assunto?: string; descricao?: string; categoria?: string }>({});
  const [falha, setFalha] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const offline = estado !== 'online';

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const novos: typeof erros = {};
    if (assunto.trim().length < 3) novos.assunto = 'Escreva em poucas palavras do que se trata, com pelo menos 3 letras.';
    else if (assunto.trim().length > 120) novos.assunto = 'O assunto pode ter até 120 caracteres.';
    if (descricao.trim().length < 10) novos.descricao = 'Conte um pouco mais, com pelo menos 10 caracteres, para a equipe entender o que aconteceu.';
    else if (descricao.trim().length > 2000) novos.descricao = 'A descrição pode ter até 2.000 caracteres.';
    if (!categoria) novos.categoria = 'Escolha o assunto que mais se aproxima.';
    setErros(novos);
    setFalha(null);
    if (Object.keys(novos).length > 0 || !categoria) return;
    setEnviando(true);
    try {
      const pedido = await abrirPedidoDeAjuda(sessao, titularId, { assunto, descricao, categoria, enviarContexto });
      void navegar(`/app/ajuda/pedidos/${pedido.id}`, { state: { recebido: pedido.numero } });
    } catch (erro) {
      setFalha(mensagemDeErro(erro));
      setEnviando(false);
    }
  }

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/ajuda" />} titulo="Pedir ajuda com o aplicativo" descricao="Conte o que aconteceu. A equipe 365 responde aqui mesmo, em Meus pedidos de ajuda." />
      <div className="flex flex-col gap-6">
        <NaoEPausa />
        <AvisoSemInternet mensagem="Para enviar o pedido, é preciso estar conectado." />
        <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-col gap-5">
          <Seletor rotulo="Sobre o que é" opcoes={OPCOES_CATEGORIA} opcaoVazia="Escolha uma opção" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaChamado | '')} erro={erros.categoria} obrigatorio />
          <Campo rotulo="Assunto" value={assunto} onChange={(e) => setAssunto(e.target.value)} erro={erros.assunto} maxLength={120} ajuda="Exemplo: o áudio para no meio" obrigatorio />
          <AreaTexto
            rotulo="O que aconteceu"
            obrigatorio
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            erro={erros.descricao}
            maxLength={2000}
            rows={6}
            ajuda="Conte o que você tentou fazer, o que apareceu na tela e desde quando. Não escreva senhas."
          />
          <CaixaSelecao
            rotulo="Enviar informações básicas do aparelho"
            descricao="Versão do aplicativo, navegador, tipo de aparelho e se havia internet. Ajuda a equipe a entender o problema. Nenhum conteúdo pessoal é enviado."
            checked={enviarContexto}
            onChange={(e) => setEnviarContexto(e.target.checked)}
          />
          {falha && (
            <Alerta tom="erro" titulo="Não foi possível enviar o pedido" urgente>
              {falha}
            </Alerta>
          )}
          <p className="text-apoio text-texto-secundario">Nesta demonstração, o pedido fica guardado neste aparelho. Nenhum e-mail ou mensagem é enviado.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Botao type="submit" icone={Send} carregando={enviando} textoCarregando="Enviando..." disabled={offline}>
              Enviar pedido
            </Botao>
            <BotaoLink to="/app/ajuda/pedidos" variante="secundario">
              Ver meus pedidos
            </BotaoLink>
          </div>
        </form>
      </div>
    </>
  );
}

/** A83 · Meus pedidos de ajuda. */
export function MeusPedidosAjuda() {
  const { titularId } = useSessao();
  const consulta = useConsulta(() => (titularId ? listarMeusPedidos(titularId) : Promise.resolve([])), [titularId]);
  const pedidos = [...(consulta.dados ?? [])].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));

  return (
    <>
      <CabecalhoPagina
        antes={<BotaoVoltar destinoPadrao="/app/ajuda" />}
        titulo="Meus pedidos de ajuda"
        descricao="Acompanhe as respostas da equipe sobre dúvidas e problemas com o aplicativo."
        acoes={
          <BotaoLink to="/app/ajuda/pedido" icone={MessageSquarePlus}>
            Novo pedido
          </BotaoLink>
        }
      />
      {consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não foi possível mostrar seus pedidos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Carregando />
      ) : pedidos.length === 0 ? (
        <EstadoVazio icone={LifeBuoy} titulo="Você ainda não fez nenhum pedido de ajuda" descricao="Quando algo no aplicativo não funcionar como esperado, conte para a equipe por aqui." acao={<BotaoLink to="/app/ajuda/pedido">Pedir ajuda</BotaoLink>} />
      ) : (
        <ul className="flex flex-col gap-3">
          {pedidos.map((p) => (
            <li key={p.id}>
              <Link to={`/app/ajuda/pedidos/${p.id}`} className="flex min-h-12 items-center gap-4 rounded-grande border border-borda bg-card p-4 foco-visivel transicao-rapida hover:border-destaque">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-semibold text-texto">{p.assunto}</span>
                  <span className="text-apoio text-texto-secundario">
                    Pedido {p.numero} · {CATEGORIA_CHAMADO[p.categoria]} · Atualizado em {formatarDataHora(p.atualizadoEm)}
                  </span>
                  <span>
                    <SeloPedido status={p.status} />
                  </span>
                </span>
                <ChevronRight aria-hidden size={22} className="shrink-0 text-texto-secundario" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function autorVisivel(i: InteracaoChamado): string {
  if (i.autor.papel === 'assinante') return 'Você';
  return i.autor.papel === 'floxhub' ? 'Equipe técnica' : 'Atendimento 365';
}

function textoInteracao(i: InteracaoChamado): string | null {
  if (i.tipo === 'abertura') return 'Pedido enviado';
  if (i.tipo === 'status' && i.statusPara) return i.statusPara === 'reaberto' && i.autor.papel === 'assinante' ? 'Você reabriu o pedido' : `Situação: ${STATUS_CHAMADO_ASSINANTE[i.statusPara]}`;
  return null;
}

/** A84 · Um pedido, com o histórico visível à pessoa, resposta e reabertura. */
export function MeuPedidoAjuda() {
  const { id = '' } = useParams();
  const local = useLocation();
  const recebido = (local.state as { recebido?: string } | null)?.recebido;
  const { sessao, titularId } = useSessao();
  const { estado } = useConexao();
  const consulta = useConsulta(() => (titularId ? obterMeuPedido(titularId, id) : Promise.resolve(null)), [titularId, id]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const offline = estado !== 'online';

  if (consulta.situacao === 'erro') return <EstadoErro titulo="Não foi possível abrir o pedido" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  const pedido = consulta.dados;
  if (!pedido)
    return (
      <EstadoVazio
        nivelTitulo={1}
        titulo="Pedido não encontrado"
        descricao="Ele pode ter sido aberto em outra conta ou em outro aparelho."
        acao={<BotaoLink to="/app/ajuda/pedidos">Ver meus pedidos</BotaoLink>}
      />
    );

  const finalizado = pedido.status === 'resolvido' || pedido.status === 'encerrado';

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!pedido) return;
    if (texto.trim().length < (finalizado ? 10 : 2)) {
      setErro(finalizado ? 'Conte em pelo menos 10 caracteres por que o problema continua.' : 'Escreva sua mensagem antes de enviar.');
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      await responderPedido(sessao, titularId, pedido.id, finalizado ? { tipo: 'reabrir', texto } : { tipo: 'mensagem', texto });
      setTexto('');
      setAviso(finalizado ? 'Pedido reaberto. A equipe vai olhar de novo.' : 'Mensagem enviada.');
      consulta.recarregar();
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/ajuda/pedidos" texto="Meus pedidos" />} titulo={pedido.assunto} descricao={`Pedido ${pedido.numero} · ${CATEGORIA_CHAMADO[pedido.categoria]}`} />
      <div className="flex flex-col gap-6">
        {recebido && (
          <Alerta tom="sucesso" titulo={`Pedido ${recebido} recebido`}>
            A equipe 365 vai responder aqui. Você pode acompanhar em Meus pedidos de ajuda.
          </Alerta>
        )}
        <dl className="flex flex-col gap-2 rounded-grande border border-borda bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <dt className="font-semibold">Situação:</dt>
            <dd>
              <SeloPedido status={pedido.status} />
            </dd>
          </div>
          <div className="flex flex-wrap gap-2">
            <dt className="font-semibold">Enviado em:</dt>
            <dd>{formatarDataHora(pedido.abertoEm)}</dd>
          </div>
          {pedido.status === 'aguardando_informacoes' && <dd className="text-texto-secundario">A equipe precisa de mais informações. Responda abaixo.</dd>}
        </dl>

        <section aria-labelledby="historico-pedido" className="flex flex-col gap-3">
          <CabecalhoSecao id="historico-pedido" titulo="Conversa" />
          <ol className="flex flex-col gap-3">
            {pedido.historico.map((i) => {
              const marco = textoInteracao(i);
              return (
                <li key={i.id} className="flex flex-col gap-1 rounded-medio border border-borda bg-card p-4">
                  <p className="text-apoio text-texto-secundario">
                    <span className="font-semibold text-texto">{autorVisivel(i)}</span> · {formatarDataHora(i.em)}
                  </p>
                  {marco && <p className="font-semibold">{marco}</p>}
                  {i.texto && <p className="whitespace-pre-line">{i.texto}</p>}
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="responder-pedido" className="flex flex-col gap-3">
          <CabecalhoSecao
            id="responder-pedido"
            titulo={finalizado ? 'O problema continua?' : 'Responder'}
            descricao={finalizado ? 'Se ainda precisa de ajuda com este assunto, reabra o pedido contando o que aconteceu.' : 'Sua mensagem fica no histórico do pedido.'}
          />
          <AvisoSemInternet mensagem="Para responder, é preciso estar conectado." />
          <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-col gap-4">
            <AreaTexto rotulo={finalizado ? 'O que continua acontecendo' : 'Sua mensagem'} value={texto} onChange={(e) => setTexto(e.target.value)} erro={erro ?? undefined} maxLength={2000} />
            {aviso && <Alerta tom="sucesso" titulo={aviso} />}
            <div>
              <Botao type="submit" icone={finalizado ? RotateCcw : Send} carregando={enviando} textoCarregando="Enviando..." disabled={offline} variante={finalizado ? 'secundario' : 'primario'}>
                {finalizado ? 'Reabrir pedido' : 'Enviar mensagem'}
              </Botao>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
