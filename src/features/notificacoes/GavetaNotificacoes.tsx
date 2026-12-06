import { BellOff } from 'lucide-react';
import { useNavigate } from 'react-router';
import { marcarNotificacaoComoLida } from '@/services/notificacoes';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { ItemNotificacao } from '@/components/ui/ItemNotificacao';
import { Dialogo } from '@/components/ui/Sobreposicao';
import type { Notificacao } from '@/types';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  consulta: { situacao: 'carregando' | 'sucesso' | 'erro'; dados: Notificacao[] | null; recarregar: () => void };
}

/** Central de notificações do assinante (estrutura do PROMPT 03; tela A17 no PROMPT 05). */
export function GavetaNotificacoes({ aberto, aoFechar, consulta }: Props) {
  const navegar = useNavigate();
  const abrir = async (n: Notificacao) => {
    if (!n.lidaEm) await marcarNotificacaoComoLida(n.id);
    consulta.recarregar();
    aoFechar();
    if (n.destino) void navegar(n.destino);
  };
  return (
    <Dialogo aberto={aberto} aoFechar={aoFechar} titulo="Avisos" variante="gaveta">
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <EsqueletoLista linhas={3} rotulo="Carregando avisos" />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não foi possível carregar os avisos" aoTentarNovamente={consulta.recarregar} />
      ) : consulta.dados && consulta.dados.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {consulta.dados.map((n) => (
            <li key={n.id}>
              <ItemNotificacao notificacao={n} aoAbrir={(item) => void abrir(item)} />
            </li>
          ))}
        </ul>
      ) : (
        <EstadoVazio icone={BellOff} titulo="Nenhum aviso por enquanto" descricao="Quando houver novidades, elas aparecem aqui." />
      )}
    </Dialogo>
  );
}
