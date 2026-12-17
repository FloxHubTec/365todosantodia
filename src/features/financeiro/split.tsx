/**
 * Peças comuns das telas do split (PROMPT 13): navegação, escolha da carteira pelo endereço,
 * selos de situação e aviso de que nada é transferido de verdade.
 */
import { NavLink, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { classesBotao } from '@/components/ui/Botao';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { provedorDados } from '@/config/ambiente';
import { NOME_BENEFICIARIO } from '@/config/split';
import { useOperador } from '@/features/administracao/comum';
import { usePermissao } from '@/hooks/usePermissao';
import { carteirasVisiveis, type IndicadorSplit } from '@/services/split';
import type { BeneficiarioChave, ModuloChave } from '@/types';
import { formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { ROTULO_SITUACAO_DISTRIBUICAO, ROTULO_STATUS_LANCAMENTO, TOM_SITUACAO_DISTRIBUICAO, type SituacaoDistribuicao, type StatusLancamento } from '@/utils/split';
import { Selo } from './comum';

const AREAS: Array<{ para: string; texto: string; modulo: ModuloChave }> = [
  { para: '/admin/financeiro/distribuicao', texto: 'Distribuição', modulo: 'distribuicao_financeira' },
  { para: '/admin/financeiro/carteira', texto: 'Carteira', modulo: 'carteira' },
  { para: '/admin/financeiro/extrato', texto: 'Extrato', modulo: 'carteira' },
  { para: '/admin/financeiro/recebimentos-futuros', texto: 'Recebimentos futuros', modulo: 'carteira' },
  { para: '/admin/financeiro/saques', texto: 'Saques', modulo: 'carteira' },
  { para: '/admin/financeiro/simulador', texto: 'Simulador de split', modulo: 'distribuicao_financeira' },
  { para: '/admin/financeiro/conciliacao-split', texto: 'Conciliação do split', modulo: 'distribuicao_financeira' },
];

/** Atalhos entre as telas do split que o perfil pode abrir. Mantém a carteira escolhida. */
export function NavegacaoSplit() {
  const permitido = usePermissao();
  const [parametros] = useSearchParams();
  const b = parametros.get('beneficiario');
  const areas = AREAS.filter((a) => permitido(a.modulo));
  if (areas.length < 2) return null;
  return (
    <nav aria-label="Distribuição e carteiras" className="mb-5 flex flex-wrap gap-2 print:hidden">
      {areas.map((a) => (
        <NavLink key={a.para} to={a.modulo === 'carteira' && b ? `${a.para}?beneficiario=${b}` : a.para} end className={({ isActive }) => classesBotao({ variante: isActive ? 'primario' : 'secundario', tamanho: 'adminPequeno' })}>
          {a.texto}
        </NavLink>
      ))}
    </nav>
  );
}

/**
 * Carteira pedida no endereço (`?beneficiario=`), limitada às que o operador pode ver. Sem
 * parâmetro, a própria. Null quando não pode ver nenhuma.
 */
export function useCarteiraDaBusca(): { beneficiario: BeneficiarioChave | null; visiveis: BeneficiarioChave[] } {
  const operador = useOperador();
  const [parametros] = useSearchParams();
  const visiveis = carteirasVisiveis(operador);
  const pedido = parametros.get('beneficiario') as BeneficiarioChave | null;
  const beneficiario = pedido && visiveis.includes(pedido) ? pedido : (visiveis[0] ?? null);
  return { beneficiario, visiveis };
}

/** O ADM Master consulta as duas carteiras; a equipe do 365 vê só a própria. */
export function TrocaCarteira({ atual, visiveis }: { atual: BeneficiarioChave; visiveis: BeneficiarioChave[] }) {
  const [parametros, setParametros] = useSearchParams();
  if (visiveis.length < 2) return null;
  return (
    <nav aria-label="Carteira consultada" className="mb-5 flex flex-wrap items-center gap-2 print:hidden">
      <span className="text-admin-corpo text-texto-secundario">Carteira:</span>
      {visiveis.map((b) => (
        <button
          key={b}
          type="button"
          aria-pressed={b === atual}
          onClick={() => {
            const novos = new URLSearchParams(parametros);
            novos.set('beneficiario', b);
            novos.delete('pagina');
            setParametros(novos, { replace: true });
          }}
          className={classesBotao({ variante: b === atual ? 'primario' : 'secundario', tamanho: 'adminPequeno' })}
        >
          {NOME_BENEFICIARIO[b]}
        </button>
      ))}
    </nav>
  );
}

/** Módulo exigido pela tela de destino de cada indicador do split. */
export function moduloDoDestinoSplit(para: string): ModuloChave {
  if (/\/(carteira|extrato|recebimentos-futuros|saques)/.test(para)) return 'carteira';
  return 'distribuicao_financeira';
}

export function CartaoIndicadorSplit({ i, carregando }: { i: IndicadorSplit; carregando?: boolean }) {
  const permitido = usePermissao();
  return <CartaoMetrica titulo={i.titulo} valor={i.valor} formatar={i.formato === 'moeda' ? formatarMoeda : formatarNumero} periodo={`${i.definicao} ${i.criterio}.`} para={permitido(moduloDoDestinoSplit(i.para)) ? i.para : undefined} carregando={carregando} />;
}

export function SeloDistribuicao({ situacao }: { situacao: SituacaoDistribuicao }) {
  return <Selo tom={TOM_SITUACAO_DISTRIBUICAO[situacao]}>{ROTULO_SITUACAO_DISTRIBUICAO[situacao]}</Selo>;
}

const TOM_LANCAMENTO: Record<StatusLancamento, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = {
  pendente: 'neutro',
  previsto: 'informacao',
  disponivel: 'sucesso',
  reservado: 'atencao',
  bloqueado: 'atencao',
  em_processamento: 'atencao',
  transferido: 'sucesso',
  cancelado: 'neutro',
  informativo: 'neutro',
};

export function SeloLancamento({ status }: { status: StatusLancamento }) {
  return <Selo tom={TOM_LANCAMENTO[status]}>{ROTULO_STATUS_LANCAMENTO[status]}</Selo>;
}

export function AvisoSplit() {
  const demonstracao = provedorDados === 'mock';
  return (
    <Alerta
      tom="informacao"
      titulo={demonstracao ? 'Demonstração: nenhum valor é dividido, liquidado ou transferido' : 'Como os valores do split são calculados'}
      className="mb-6 print:hidden"
    >
      {demonstracao
        ? 'Valores calculados com dados fictícios pela regra guardada em cada venda. Na segunda fase, a divisão e os saldos vêm do provedor de pagamento escolhido e são conferidos com ele.'
        : 'A divisão usa a regra guardada em cada venda. Saldos e liquidações são conferidos com o provedor de pagamento; esta tela não transfere valores.'}
    </Alerta>
  );
}
