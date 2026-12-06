import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { iconeDoConteudo, ICONE_JORNADA } from '@/features/conteudos/icones';
import { rotaDaEtapa } from '@/features/conteudos/jornadas';
import { VOCABULARIO } from '@/features/conteudos/rotulos';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import { resumoJornada } from '@/services/jornadas';
import type { Jornada, TipoJornada } from '@/types';
import { dataCivil, formatarTempoPlayer } from '@/utils/formatacao';

const FRASE: Record<TipoJornada, string> = { serie: 'Continue sua aula.', curso: 'Continue sua aula.', treinamento: 'Continue sua aula.', travessia: 'Retome sua travessia.', retiro: 'Retome seu retiro.' };

interface ItemContinuidade {
  chave: string;
  frase: string;
  titulo: string;
  detalhe: string | null;
  para: string;
  icone: ReturnType<typeof iconeDoConteudo>;
  atualizadoEm: string;
}

/**
 * Tudo o que a pessoa começou e não terminou (PROMPT 06, seção 24), dos registros pessoais:
 * aulas, Travessias, retiros, áudios, vídeos e leituras. Pronto para Hoje e Perfil (PROMPT 08).
 */
export function useContinuidade(filtro?: (j: Jornada) => boolean) {
  const { progresso, participacoes, carregado } = useBibliotecaPessoal();
  const { assinatura } = useSessao();
  const abertos = [...progresso.values()].filter((p) => !p.concluidoEm && (p.posicaoSegundos > 0 || (p.paginaAtual ?? 0) > 1 || (p.fracaoLeitura ?? 0) > 0.05));
  const chave = `${abertos.map((p) => `${p.conteudoId}:${p.atualizadoEm}`).join(',')}|${[...participacoes.values()].map((p) => `${p.jornadaId}:${p.atualizadoEm}`).join(',')}`;
  const consulta = useConsulta(async () => {
    const ids = abertos.map((p) => p.conteudoId);
    const [jornadas, conteudos] = await Promise.all([listarJornadas(), ids.length ? listarConteudos({ ids }) : Promise.resolve([])]);
    return { jornadas, conteudos };
  }, [chave]);

  const itens: ItemContinuidade[] = [];
  const contexto = { hoje: dataCivil(), planoId: assinatura?.planoId ?? null };
  for (const p of participacoes.values()) {
    const j = consulta.dados?.jornadas.find((x) => x.id === p.jornadaId);
    if (!j || p.concluidaEm || (filtro && !filtro(j))) continue;
    const resumo = resumoJornada(j, p, contexto);
    if (resumo.concluida) continue;
    const alvo = resumo.proxima ?? resumo.etapas.find((s) => s.etapa.id === p.ultimaEtapaId) ?? null;
    if (!alvo) continue;
    const v = VOCABULARIO[j.tipo];
    itens.push({ chave: j.id, frase: FRASE[j.tipo], titulo: j.titulo, detalhe: `${v.etapa.charAt(0).toUpperCase() + v.etapa.slice(1)} ${alvo.etapa.numero}: ${alvo.etapa.titulo}`, para: rotaDaEtapa(j, alvo.etapa), icone: ICONE_JORNADA[j.tipo], atualizadoEm: p.atualizadoEm });
  }
  if (!filtro) {
    for (const c of consulta.dados?.conteudos ?? []) {
      const p = progresso.get(c.id);
      if (!p || c.somenteEmColecao) continue;
      const leitura = c.tipoMidia === 'pdf' || c.tipoMidia === 'texto';
      itens.push({
        chave: c.id,
        frase: c.tipoMidia === 'audio' ? 'Continue ouvindo.' : c.tipoMidia === 'video' ? 'Continue assistindo.' : 'Volte à sua leitura.',
        titulo: c.titulo,
        detalhe: leitura ? (p.paginaAtual ? `Página ${p.paginaAtual}` : null) : `Parou em ${formatarTempoPlayer(p.posicaoSegundos)}`,
        para: c.tipoMidia === 'audio' ? `/app/ouvir/${c.id}` : leitura ? `/app/conteudo/${c.id}/ler` : `/app/conteudo/${c.id}`,
        icone: iconeDoConteudo(c.tipoMidia, 'explorar'),
        atualizadoEm: p.atualizadoEm,
      });
    }
  }
  return { carregado: carregado && consulta.situacao !== 'carregando', itens: itens.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)) };
}

export function ContinuarDeOndeParei({ filtro, limite = 4, titulo = 'Continuar de onde parei', id = 'titulo-continuar' }: { filtro?: (j: Jornada) => boolean; limite?: number; titulo?: string; id?: string }) {
  const { itens } = useContinuidade(filtro);
  if (itens.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <CabecalhoSecao id={id} titulo={titulo} />
      <ul className="flex flex-col gap-3">
        {itens.slice(0, limite).map(({ chave, frase, titulo: nome, detalhe, para, icone: Icone }) => (
          <li key={chave}>
            <Link to={para} className="flex min-h-20 items-center gap-4 rounded-grande border border-destaque bg-card-selecionado p-4 pressionavel foco-visivel transicao-rapida">
              <Icone aria-hidden size={28} strokeWidth={1.5} className="shrink-0 text-destaque" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-semibold text-destaque">{frase}</span>
                <span className="hyphens-auto break-words font-semibold">{nome}</span>
                {detalhe && <span className="text-apoio text-texto-secundario">{detalhe}</span>}
              </span>
              <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
