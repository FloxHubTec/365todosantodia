import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { ChevronRight, CircleCheck, Clock, Heart, Lock, WifiOff } from 'lucide-react';
import { CardLink } from '@/components/ui/Card';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { acessoAoConteudo } from '@/services/elegibilidade';
import type { Autor, Conteudo, ModuloConteudo } from '@/types';
import { cx } from '@/utils/classes';
import { dataCivil, formatarDuracaoCurta } from '@/utils/formatacao';
import { CapaConteudo } from './CapaConteudo';
import { useCapaDe } from './capas';
import { iconeDoConteudo } from './icones';
import { TIPO_MIDIA } from './rotulos';

interface Props {
  conteudo: Conteudo;
  autor?: Autor;
  modulo: ModuloConteudo;
  /** Informação extra, como "Recebido em 02/12". */
  nota?: string;
}

/** Item de lista de conteúdo, inteiro clicável, usado em todos os módulos (A30). */
export function CardConteudo({ conteudo: c, autor, modulo, nota }: Props) {
  const { progresso, ehFavorito, arquivoLocal } = useBibliotecaPessoal();
  const { estado } = useConexao();
  const { planoAcesso } = useSessao();
  const capaDe = useCapaDe();
  const salvo = progresso.get(c.id);
  const acesso = acessoAoConteudo(c, { planoId: planoAcesso, hoje: dataCivil() }).situacao;
  const semInternet = estado === 'offline' && c.arquivoUrl !== null && !arquivoLocal(c.id);
  const detalhes = [TIPO_MIDIA[c.tipoMidia], c.duracaoSegundos ? formatarDuracaoCurta(c.duracaoSegundos) : null, c.paginas ? `${c.paginas} páginas` : null].filter(Boolean).join(' · ');
  const feito = c.tipoMidia === 'audio' ? 'Ouvido' : c.tipoMidia === 'video' ? 'Assistido' : c.tipoMidia === 'texto' || c.tipoMidia === 'pdf' ? 'Lido' : 'Concluído';

  return (
    <CardLink to={`/app/conteudo/${c.id}`} className={cx('flex items-center gap-4 p-4', semInternet && 'opacity-70')}>
      <CapaConteudo url={capaDe(c, 'pequena')} icone={iconeDoConteudo(c.tipoMidia, modulo)} className="w-16 shrink-0 celular:w-20" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="hyphens-auto break-words text-titulo-item font-semibold">{c.titulo}</span>
        <span className="text-apoio text-texto-secundario">{detalhes}</span>
        {autor && <span className="text-legenda text-texto-secundario">{autor.nome}</span>}
        {nota && <span className="text-legenda text-texto-secundario">{nota}</span>}
        <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-legenda hyphens-auto wrap-anywhere">
          {acesso === 'outro_plano' && (
            <span className="inline-flex min-w-0 items-center gap-1 text-texto-secundario">
              <Lock aria-hidden size={14} /> {planoAcesso === PLANO_GRATIS ? 'Disponível para assinantes' : 'Disponível em outro plano'}
            </span>
          )}
          {acesso === 'indisponivel' && (
            <span className="inline-flex min-w-0 items-center gap-1 text-texto-secundario">
              <Clock aria-hidden size={14} /> Temporariamente indisponível
            </span>
          )}
          {salvo?.concluidoEm ? (
            <span className="inline-flex items-center gap-1 text-sucesso">
              <CircleCheck aria-hidden size={14} /> {feito}
            </span>
          ) : salvo ? (
            <span className="text-destaque">Em andamento</span>
          ) : null}
          {ehFavorito(c.id) && (
            <span className="inline-flex items-center gap-1 text-destaque">
              <Heart aria-hidden size={14} fill="currentColor" /> Favorito
            </span>
          )}
          {semInternet && (
            <span className="inline-flex min-w-0 items-center gap-1 text-texto-secundario">
              <WifiOff aria-hidden size={14} /> Disponível quando a internet voltar
            </span>
          )}
        </span>
      </span>
      <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
    </CardLink>
  );
}
