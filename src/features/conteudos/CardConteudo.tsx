import { ChevronRight, CircleCheck, Heart, Lock, WifiOff } from 'lucide-react';
import { CardLink } from '@/components/ui/Card';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { liberadoNoPlano } from '@/services/conteudos';
import type { Autor, Conteudo, ModuloConteudo } from '@/types';
import { cx } from '@/utils/classes';
import { formatarDuracaoCurta } from '@/utils/formatacao';
import { CapaConteudo } from './CapaConteudo';
import { ICONE_MODULO } from './icones';
import { TIPO_MIDIA } from './rotulos';

interface Props {
  conteudo: Conteudo;
  autor?: Autor;
  modulo: ModuloConteudo;
}

/** Item de lista de conteúdo, inteiro clicável, usado em todos os módulos (A30). */
export function CardConteudo({ conteudo: c, autor, modulo }: Props) {
  const { progresso, ehFavorito, arquivoLocal } = useBibliotecaPessoal();
  const { estado } = useConexao();
  const { assinatura } = useSessao();
  const salvo = progresso.get(c.id);
  const liberado = liberadoNoPlano(c, assinatura?.planoId ?? null);
  const semInternet = estado === 'offline' && c.arquivoUrl !== null && !arquivoLocal(c.id);
  const detalhes = [TIPO_MIDIA[c.tipoMidia], c.duracaoSegundos ? formatarDuracaoCurta(c.duracaoSegundos) : null].filter(Boolean).join(' · ');

  return (
    <CardLink to={`/app/conteudo/${c.id}`} className={cx('flex items-center gap-4 p-4', semInternet && 'opacity-70')}>
      <CapaConteudo url={c.capaUrl} icone={ICONE_MODULO[modulo]} className="w-16 shrink-0 celular:w-20" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-titulo-item font-semibold">{c.titulo}</span>
        <span className="text-apoio text-texto-secundario">{detalhes}</span>
        {autor && <span className="text-legenda text-texto-secundario">{autor.nome}</span>}
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-legenda">
          {!liberado && (
            <span className="inline-flex items-center gap-1 text-texto-secundario">
              <Lock aria-hidden size={14} /> Disponível em outros planos
            </span>
          )}
          {salvo?.concluidoEm ? (
            <span className="inline-flex items-center gap-1 text-sucesso">
              <CircleCheck aria-hidden size={14} /> {c.tipoMidia === 'audio' ? 'Ouvido' : 'Concluído'}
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
            <span className="inline-flex items-center gap-1 text-texto-secundario">
              <WifiOff aria-hidden size={14} /> Disponível quando a internet voltar
            </span>
          )}
        </span>
      </span>
      <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
    </CardLink>
  );
}
