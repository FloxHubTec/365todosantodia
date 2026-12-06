import { useEffect, useId, useState } from 'react';
import { ArrowLeft, ArrowRight, CircleCheck, Clock, Lock, MessageCircleQuestion, NotebookPen, Save } from 'lucide-react';
import { Link } from 'react-router';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { useFocoNoTitulo } from '@/features/acesso/useFocoNoTitulo';
import { AutorConteudo } from '@/features/conteudos/AutorConteudo';
import { AvisoAcesso } from '@/features/conteudos/AvisoAcesso';
import { AvisoCuidado } from '@/features/conteudos/AvisoCuidado';
import { DetalheConteudo } from '@/features/conteudos/DetalheConteudo';
import { MarcadorEtapa, rotaDaEtapa, rotaDaJornada, useResumoJornada } from '@/features/conteudos/jornadas';
import { MateriaisComplementares } from '@/features/conteudos/MateriaisComplementares';
import { VOCABULARIO } from '@/features/conteudos/rotulos';
import { useAutores } from '@/features/conteudos/useAcervo';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos } from '@/services/conteudos';
import type { SituacaoEtapa } from '@/services/jornadas';
import { obterAnotacao, salvarAnotacao } from '@/services/uso';
import type { EtapaJornada, Jornada, VinculoRegistro } from '@/types';
import { formatarData, formatarDiaMes } from '@/utils/formatacao';

const COMECAR: Record<Jornada['tipo'], string> = { serie: 'a série', curso: 'o curso', treinamento: 'o treinamento', travessia: 'a travessia', retiro: 'o retiro' };

/** Texto amigável de quando abre: etapa fechada não é erro do aplicativo (PROMPT 06, seção 16). */
function textoBloqueio(s: SituacaoEtapa, j: Jornada) {
  const v = VOCABULARIO[j.tipo];
  if (s.liberaEm) return `Esta ${v.etapa} fica disponível em ${formatarDiaMes(s.liberaEm)}.`;
  if (s.aguarda === 'anterior') return `Esta ${v.etapa} abre quando você concluir a ${v.etapa} anterior.`;
  return `Esta ${v.etapa} abre ${s.etapa.numero - 1} ${s.etapa.numero === 2 ? 'dia' : 'dias'} depois que você começar ${COMECAR[j.tipo]}.`;
}

/**
 * Página de aula (A52) e de etapa de Travessia ou retiro (A59). Os conteúdos da etapa usam o
 * detalhe comum (A30) com os mesmos players. Abrir registra onde a pessoa parou; concluir
 * exige o toque em "Concluir" e vale só para esta coleção.
 */
export function PaginaEtapa({ jornada: j, etapa }: { jornada: Jornada; etapa: EtapaJornada }) {
  const { resumo, acesso, participacao } = useResumoJornada(j);
  const biblioteca = useBibliotecaPessoal();
  const autores = useAutores();
  const v = VOCABULARIO[j.tipo];
  const situacao = resumo.etapas.find((s) => s.etapa.id === etapa.id);
  const indice = j.etapas.findIndex((e) => e.id === etapa.id);
  const anterior = j.etapas[indice - 1];
  const seguinte = resumo.etapas[indice + 1];
  const modulo = j.modulos.find((m) => m.id === etapa.moduloId);
  const aberta = acesso.situacao === 'liberado' && (situacao?.estado === 'disponivel' || situacao?.estado === 'concluida');
  const concluidaEm = participacao?.etapasConcluidas[etapa.id];
  const titulo = useFocoNoTitulo<HTMLHeadingElement>(etapa.id);
  const [concluindo, setConcluindo] = useState(false);
  const { abrirEtapa } = biblioteca;

  useEffect(() => {
    if (aberta) abrirEtapa(j, etapa.id);
  }, [aberta, abrirEtapa, j, etapa.id]);

  const sobretitulo = [j.titulo, modulo ? `Módulo ${j.modulos.indexOf(modulo) + 1}: ${modulo.titulo}` : null].filter(Boolean).join(' · ');

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link to={rotaDaJornada(j)} className="sobretitulo inline-flex toque-minimo items-center self-start rounded-medio text-sobretitulo text-destaque underline-offset-4 foco-visivel hover:underline">
          {sobretitulo}
        </Link>
        <h1 ref={titulo} tabIndex={-1} className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold focus:outline-none">
          {etapa.titulo}
        </h1>
        <p className="text-apoio text-texto-secundario">
          {v.etapa.charAt(0).toUpperCase() + v.etapa.slice(1)} {etapa.numero} de {j.etapas.length}
        </p>
        {situacao && <MarcadorEtapa situacao={situacao} tipo={j.tipo} />}
        <AutorConteudo autor={autores.get(j.autorId)} />
      </header>

      {acesso.situacao !== 'liberado' ? (
        <AvisoAcesso acesso={acesso} item={`esta ${v.etapa}`} jornadaId={j.id} />
      ) : situacao?.estado === 'fora_do_plano' ? (
        <AvisoAcesso acesso={{ situacao: 'outro_plano' }} item={`esta ${v.etapa}`} jornadaId={j.id} />
      ) : situacao?.estado === 'bloqueada' ? (
        <div className="flex flex-col items-start gap-3 rounded-grande border border-borda bg-card p-5" role="status">
          <p className="inline-flex items-center gap-2 font-semibold">
            <Clock aria-hidden size={20} className="shrink-0 text-destaque" /> Ainda não está aberta
          </p>
          <p className="text-texto-secundario">{textoBloqueio(situacao, j)}</p>
          {anterior && (
            <BotaoLink to={rotaDaEtapa(j, anterior)} variante="secundario" tamanho="compacto" icone={ArrowLeft}>
              Ir para a {v.etapa} anterior
            </BotaoLink>
          )}
        </div>
      ) : (
        <>
          {etapa.descricao && <p className="text-texto-secundario">{etapa.descricao}</p>}
          {etapa.texto?.map((p) => (
            <p key={p} className="max-w-leitura text-leitura">
              {p}
            </p>
          ))}
          <ConteudosDaEtapa ids={etapa.conteudoIds} tituloEtapa={etapa.titulo} />
          {etapa.pergunta && (
            <section aria-labelledby={`pergunta-${etapa.id}`} className="flex flex-col gap-2 rounded-grande bg-superficie-clara p-5 text-texto-sobre-claro">
              <h2 id={`pergunta-${etapa.id}`} className="inline-flex items-center gap-2 font-semibold">
                <MessageCircleQuestion aria-hidden size={20} className="shrink-0" /> Para refletir
              </h2>
              <p className="font-titulo text-titulo-destaque">{etapa.pergunta}</p>
              <BotaoLink to={`/app/diario/escrever?etapa=${etapa.id}`} icone={NotebookPen} tamanho="compacto" className="self-start">
                Escrever minha reflexão no diário
              </BotaoLink>
            </section>
          )}
          {etapa.permiteAnotacoes && <AnotacaoPessoal etapaId={etapa.id} vinculo={{ jornadaId: j.id, etapaId: etapa.id, conteudoId: null, titulo: `${j.titulo}: ${etapa.titulo}`, rota: rotaDaEtapa(j, etapa) }} />}
          <MateriaisComplementares ids={etapa.materiais} id={`materiais-${etapa.id}`} />
          <section aria-label="Conclusão" className="flex flex-col items-start gap-3 border-t border-divisor pt-5">
            {concluidaEm ? (
              <p className="inline-flex items-center gap-2 font-semibold text-sucesso" role="status">
                <CircleCheck aria-hidden size={20} /> {v.concluida} em {formatarData(concluidaEm)}.
              </p>
            ) : (
              <Botao
                icone={CircleCheck}
                carregando={concluindo}
                onClick={async () => {
                  setConcluindo(true);
                  await biblioteca.concluirEtapa(j, etapa.id);
                  setConcluindo(false);
                }}
              >
                {v.concluir}
              </Botao>
            )}
            {resumo.concluida && <p className="font-semibold">Você concluiu todas as {v.etapas}. Parabéns pela constância.</p>}
          </section>
        </>
      )}

      <nav aria-label={`Outras ${v.etapas}`} className="flex flex-col gap-3 celular:flex-row celular:justify-between">
        {anterior ? (
          <BotaoLink to={rotaDaEtapa(j, anterior)} variante="secundario" icone={ArrowLeft}>
            {v.etapa === 'aula' ? 'Aula anterior' : 'Etapa anterior'}
          </BotaoLink>
        ) : (
          <span />
        )}
        {seguinte &&
          (aberta && (seguinte.estado === 'disponivel' || seguinte.estado === 'concluida') ? (
            <BotaoLink to={rotaDaEtapa(j, seguinte.etapa)} iconeDireita={ArrowRight}>
              {v.etapa === 'aula' ? 'Próxima aula' : 'Próxima etapa'}
            </BotaoLink>
          ) : (
            <p className="inline-flex items-center gap-2 text-apoio text-texto-secundario">
              <Lock aria-hidden size={18} className="shrink-0" />
              {seguinte.estado === 'fora_do_plano' ? `A próxima ${v.etapa} não está incluída no seu plano.` : `Próxima: ${textoBloqueio(seguinte, j)}`}
            </p>
          ))}
      </nav>
      <BotaoLink to={rotaDaJornada(j)} variante="terciario" tamanho="compacto" className="self-start">
        Ver todas as {v.etapas}
      </BotaoLink>
      {j.modulo === 'mente' && <AvisoCuidado />}
      {j.demonstrativo && <AvisoDemonstracao titulo="Estrutura de demonstração">Conteúdos feitos pela equipe do aplicativo como exemplo. Os oficiais substituem este material.</AvisoDemonstracao>}
    </article>
  );
}

function ConteudosDaEtapa({ ids, tituloEtapa }: { ids: string[]; tituloEtapa: string }) {
  const consulta = useConsulta(async () => {
    const lista = await listarConteudos({ ids });
    return ids.flatMap((id) => lista.find((c) => c.id === id) ?? []);
  }, [ids.join(',')]);
  if (ids.length === 0) return null;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <p className="text-texto-secundario">Carregando...</p>;
  return (
    <div className="flex flex-col gap-8">
      {(consulta.dados ?? []).map((c) => (
        <section key={c.id} className="flex flex-col gap-4 rounded-grande border border-borda p-4 celular:p-5">
          <DetalheConteudo conteudo={c} nivelTitulo={2} emColecao tituloOculto={c.titulo === tituloEtapa} />
        </section>
      ))}
    </div>
  );
}

/** Anotação privada da aula: fica só neste aparelho e nunca vai para administração ou diagnóstico. */
/** Anotação da aula: guardada como registro do diário (tipo `aula`), aparece em Minhas reflexões. */
function AnotacaoPessoal({ etapaId, vinculo }: { etapaId: string; vinculo: VinculoRegistro }) {
  const { sessao } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const id = useId();
  const consulta = useConsulta(() => obterAnotacao(assinanteId, etapaId), [assinanteId, etapaId]);
  const [texto, setTexto] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const valor = texto ?? consulta.dados?.texto ?? '';
  return (
    <section aria-labelledby={`${id}-titulo`} className="flex flex-col gap-3">
      <CabecalhoSecao id={`${id}-titulo`} titulo="Minhas anotações" />
      <label htmlFor={id} className="inline-flex items-center gap-2 font-semibold">
        <NotebookPen aria-hidden size={20} className="shrink-0 text-destaque" /> Escreva o que quiser lembrar desta aula
      </label>
      <textarea
        id={id}
        value={valor}
        rows={4}
        onChange={(e) => {
          setTexto(e.target.value);
          setSalvo(false);
        }}
        aria-describedby={`${id}-ajuda`}
        className="min-h-32 w-full rounded-medio border-[1.5px] border-borda-controle bg-superficie p-3 text-corpo text-texto foco-visivel"
      />
      <p id={`${id}-ajuda`} className="text-apoio text-texto-secundario">
        Só você vê esta anotação. Ela fica salva neste aparelho.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Botao
          variante="secundario"
          tamanho="compacto"
          icone={Save}
          onClick={async () => {
            await salvarAnotacao(assinanteId, { etapaId, texto: valor, atualizadoEm: new Date().toISOString(), vinculo });
            setSalvo(true);
          }}
        >
          Salvar anotação
        </Botao>
        {salvo && (
          <span role="status" className="text-apoio font-semibold text-sucesso">
            Anotação salva neste aparelho.
          </span>
        )}
      </div>
    </section>
  );
}
