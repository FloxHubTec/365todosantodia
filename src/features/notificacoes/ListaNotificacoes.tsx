import { BellOff, CheckCheck } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { ItemNotificacao } from '@/components/ui/ItemNotificacao';
import type { Notificacao } from '@/types';
import { useNotificacoes } from './NotificacoesContext';

/** Lista de avisos com "Marcar todos como lidos". Usada na gaveta e na central (A17). */
export function ListaNotificacoes({ filtro, aoAbrir }: { filtro?: (n: Notificacao) => boolean; aoAbrir?: () => void }) {
  const { consulta, naoLidas, abrir, marcarTodas } = useNotificacoes();
  if (consulta.situacao === 'carregando' && !consulta.dados) return <EsqueletoLista linhas={3} rotulo="Carregando avisos" />;
  if (consulta.situacao === 'erro') return <EstadoErro titulo="Não foi possível carregar os avisos" aoTentarNovamente={consulta.recarregar} />;
  const lista = (consulta.dados ?? []).filter(filtro ?? (() => true));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-texto-secundario" role="status">
          {naoLidas === 0 ? 'Nenhum aviso novo.' : naoLidas === 1 ? '1 aviso novo.' : `${naoLidas} avisos novos.`}
        </p>
        {naoLidas > 0 && (
          <Botao variante="terciario" tamanho="compacto" icone={CheckCheck} onClick={() => void marcarTodas()}>
            Marcar todos como lidos
          </Botao>
        )}
      </div>
      {lista.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {lista.map((n) => (
            <li key={n.id}>
              <ItemNotificacao
                notificacao={n}
                aoAbrir={(item) => {
                  aoAbrir?.();
                  void abrir(item);
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EstadoVazio icone={BellOff} titulo="Nenhum aviso por enquanto" descricao="Quando houver novidades, elas aparecem aqui." />
      )}
    </div>
  );
}
