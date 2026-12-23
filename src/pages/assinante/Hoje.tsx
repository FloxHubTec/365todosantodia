import { ChevronRight, PlayCircle, Type, type LucideIcon } from 'lucide-react';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CardLink } from '@/components/ui/Card';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoAssinatura } from '@/features/assinaturas/AvisoAssinatura';
import { CardConteudo } from '@/features/conteudos/CardConteudo';
import { useAutores } from '@/features/conteudos/useAcervo';
import { useModuloDe } from '@/features/conteudos/useModuloDe';
import { CardBoasVindas } from '@/features/hoje/CardBoasVindas';
import { CardPausaDiaria } from '@/features/hoje/CardPausaDiaria';
import { ModulosAcessoRapido } from '@/features/hoje/ModulosAcessoRapido';
import { SeletorHumor } from '@/features/hoje/SeletorHumor';
import { ConviteNotificacoes } from '@/features/notificacoes/ConviteNotificacoes';
import { tutorialResolvido } from '@/features/tutorial/estado';
import { useConsulta } from '@/hooks/useConsulta';
import { obterBoasVindas, obterConteudo, obterMensagemDoDia } from '@/services/conteudos';
import { obterAudioDoDia } from '@/services/distribuicao';
import { DownloadAutomaticoDoDia } from '@/features/conteudos/DownloadAutomatico';
import { dataCivil, formatarDataExtenso, primeiroNome, saudacao } from '@/utils/formatacao';

interface Atalho {
  para: string;
  titulo: string;
  descricao: string;
  icone: LucideIcon;
}
const APRESENTACAO: Atalho = { para: '/tutorial', titulo: 'Conheça o aplicativo', descricao: 'Uma apresentação curta de cada parte do 365.', icone: PlayCircle };
const VISUALIZACAO: Atalho = { para: '/app/perfil/visualizacao', titulo: 'Ajustar visualização', descricao: 'Deixe o texto do tamanho mais confortável para você.', icone: Type };

/** A16. Data e saudação no fuso de Recife; pausa diária pelo motor de distribuição (RN-04). */
export function Hoje() {
  const { sessao, titularId } = useSessao();
  const assinanteId = titularId ?? '';
  const agora = new Date();
  const hoje = dataCivil(agora);
  const autores = useAutores();
  const mensagem = useConsulta(() => obterMensagemDoDia(hoje), [hoje]);
  const boasVindas = useConsulta(obterBoasVindas, []);
  const pausa = useConsulta(async () => {
    const distribuicao = await obterAudioDoDia(assinanteId, hoje);
    return distribuicao.conteudoId ? obterConteudo(distribuicao.conteudoId) : null;
  }, [assinanteId, hoje]);
  const atalhos: Atalho[] = [...(tutorialResolvido() ? [] : [APRESENTACAO]), VISUALIZACAO];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="sobretitulo text-sobretitulo text-texto-secundario">{formatarDataExtenso(agora)}</p>
        <h1 className="font-titulo text-saudacao font-semibold">
          {saudacao(agora)}, {primeiroNome(sessao?.usuario.nome ?? '')}!
        </h1>
        {mensagem.dados && <p className="text-texto-secundario">{mensagem.dados}</p>}
      </header>
      <AvisoAssinatura />
      <ConviteNotificacoes />
      {boasVindas.dados && <CardBoasVindas conteudo={boasVindas.dados} />}
      <CardPausaDiaria situacao={pausa.situacao} conteudo={pausa.dados ?? null} autor={pausa.dados ? autores.get(pausa.dados.autorId) : undefined} aoTentarNovamente={pausa.recarregar} />
      {pausa.situacao !== 'carregando' && <DownloadAutomaticoDoDia conteudo={pausa.dados ?? null} />}
      {assinanteId && <SeletorHumor assinanteId={assinanteId} />}
      <ModulosAcessoRapido />
      <ContinuarDeOndeParou ignorar={[pausa.dados?.id, boasVindas.dados?.id]} />
      <section aria-labelledby="titulo-comecar">
        <CabecalhoSecao id="titulo-comecar" titulo="Para começar" />
        <ul className="flex flex-col gap-3">
          {atalhos.map(({ para, titulo, descricao, icone: Icone }) => (
            <li key={para}>
              <CardLink to={para} className="flex items-center gap-4">
                <Icone aria-hidden size={32} strokeWidth={1.5} className="shrink-0 text-destaque" />
                <span className="flex flex-1 flex-col gap-1">
                  <span className="text-titulo-item font-semibold">{titulo}</span>
                  <span className="text-apoio text-texto-secundario">{descricao}</span>
                </span>
                <ChevronRight aria-hidden size={24} className="shrink-0 text-destaque" />
              </CardLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** O último áudio começado e não concluído, para retomar exatamente onde parou. */
function ContinuarDeOndeParou({ ignorar }: { ignorar: Array<string | undefined> }) {
  const { progresso } = useBibliotecaPessoal();
  const autores = useAutores();
  const moduloDe = useModuloDe();
  const ultimo = [...progresso.values()].filter((p) => !p.concluidoEm && p.posicaoSegundos > 0 && !ignorar.includes(p.conteudoId)).sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))[0];
  const consulta = useConsulta(async () => (ultimo ? obterConteudo(ultimo.conteudoId) : null), [ultimo?.conteudoId]);
  const c = consulta.dados;
  if (!ultimo || !c) return null;
  return (
    <section aria-labelledby="titulo-continuar">
      <CabecalhoSecao id="titulo-continuar" titulo="Continuar de onde parou" />
      <CardConteudo conteudo={c} autor={autores.get(c.autorId)} modulo={moduloDe(c)} />
    </section>
  );
}
