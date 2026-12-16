/**
 * Peças comuns da central financeira (PROMPT 12): navegação entre as telas, selos de situação,
 * aviso de demonstração e diálogo de justificativa. Textos objetivos, sem jargão do provedor.
 */
import { useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink, classesBotao } from '@/components/ui/Botao';
import { AreaTexto } from '@/components/ui/Campo';
import { SeloStatus, type TomStatus } from '@/components/ui/SeloStatus';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { provedorDados } from '@/config/ambiente';
import { PARAMETROS_DEMONSTRATIVOS, ROTULO_ESTADO_FINANCEIRO, TOM_ESTADO_FINANCEIRO } from '@/config/financeiro';
import { usePermissao } from '@/hooks/usePermissao';
import type { EstadoFinanceiro, MetodoPagamento, ModuloChave } from '@/types';
import { mensagemDeErro } from '@/types/erros';

export const linkTexto = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

const AREAS: Array<{ para: string; texto: string; modulo: ModuloChave }> = [
  { para: '/admin/financeiro', texto: 'Central', modulo: 'financeiro' },
  { para: '/admin/financeiro/vendas', texto: 'Vendas', modulo: 'vendas' },
  { para: '/admin/financeiro/transacoes', texto: 'Transações', modulo: 'transacoes' },
  { para: '/admin/financeiro/pix', texto: 'PIX', modulo: 'transacoes' },
  { para: '/admin/financeiro/cartao', texto: 'Cartão', modulo: 'transacoes' },
  { para: '/admin/financeiro/recorrencia', texto: 'Recorrência', modulo: 'recebimentos' },
  { para: '/admin/financeiro/a-receber', texto: 'A receber', modulo: 'recebimentos' },
  { para: '/admin/financeiro/reembolsos', texto: 'Reembolsos', modulo: 'reembolsos' },
  { para: '/admin/financeiro/ocorrencias', texto: 'Estornos e contestações', modulo: 'transacoes' },
  { para: '/admin/financeiro/conciliacao', texto: 'Conciliação', modulo: 'conciliacao' },
  { para: '/admin/financeiro/tarifas', texto: 'Tarifas', modulo: 'tarifas' },
  { para: '/admin/financeiro/cupons', texto: 'Cupons', modulo: 'cupons' },
  { para: '/admin/financeiro/distribuicao', texto: 'Distribuição e carteiras', modulo: 'distribuicao_financeira' },
];

/** Atalhos entre as telas financeiras que o perfil pode abrir. */
export function NavegacaoFinanceira() {
  const permitido = usePermissao();
  const areas = AREAS.filter((a) => permitido(a.modulo));
  if (areas.length < 2) return null;
  return (
    <nav aria-label="Áreas financeiras" className="mb-5 flex flex-wrap gap-2 print:hidden">
      {areas.map((a) => (
        <NavLink
          key={a.para}
          to={a.para}
          end
          className={({ isActive }) => classesBotao({ variante: isActive ? 'primario' : 'secundario', tamanho: 'adminPequeno' })}
        >
          {a.texto}
        </NavLink>
      ))}
    </nav>
  );
}

export function VoltarCentral() {
  return (
    <BotaoLink to="/admin/financeiro" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Central financeira
    </BotaoLink>
  );
}

export function SeloEstado({ estado }: { estado: EstadoFinanceiro }) {
  return (
    <SeloStatus tom={TOM_ESTADO_FINANCEIRO[estado]} tamanho="admin">
      {ROTULO_ESTADO_FINANCEIRO[estado]}
    </SeloStatus>
  );
}

export function Selo({ tom, children }: { tom: TomStatus; children: string }) {
  return (
    <SeloStatus tom={tom} tamanho="admin">
      {children}
    </SeloStatus>
  );
}

export const textoMetodo = (m: MetodoPagamento, parcelas = 1) => (m === 'pix' ? 'PIX' : parcelas > 1 ? `Cartão em ${parcelas}x` : 'Cartão à vista');

export function AvisoDemonstracao({ children }: { children?: ReactNode }) {
  const demonstracao = provedorDados === 'mock';
  // Com dados reais, só o que for instrução de verdade continua aparecendo.
  if (!demonstracao && !children) return null;
  return (
    <Alerta tom="informacao" titulo={demonstracao ? 'Ambiente de demonstração' : 'Sobre estes valores'} className="mb-5">
      {demonstracao ? (
        <>
          Valores fictícios, sem pagamento real, sem provedor conectado e sem dado de cartão. Tarifas e prazos seguem os parâmetros demonstrativos {PARAMETROS_DEMONSTRATIVOS.versao}, que não correspondem a nenhum provedor. {children}
        </>
      ) : (
        children
      )}
    </Alerta>
  );
}

/** Link para a ficha da pessoa quando o perfil tem acesso ao CRM; senão, só o nome. */
export function NomeAssinante({ id, nome, numero }: { id: string; nome: string; numero?: string }) {
  const permitido = usePermissao();
  return (
    <span className="flex flex-col">
      {permitido('crm') ? (
        <Link to={`/admin/assinantes/${id}`} className={linkTexto}>
          {nome}
        </Link>
      ) : (
        <span className="font-semibold">{nome}</span>
      )}
      {numero && <span className="text-admin-legenda text-texto-secundario numeros-tabulares">{numero}</span>}
    </span>
  );
}

/** Link para a ficha da venda quando o perfil pode abrir vendas. */
export function LinkVenda({ id, children }: { id: string; children: ReactNode }) {
  const permitido = usePermissao();
  return permitido('vendas') ? (
    <Link to={`/admin/financeiro/vendas/${id}`} className={linkTexto}>
      {children}
    </Link>
  ) : (
    <span>{children}</span>
  );
}

/** Identificador curto para leitura humana; o completo fica no título e na exportação. */
export const idCurto = (id: string) => id.replace(/-/g, '').slice(-8).toUpperCase();

interface DialogoJustificativaProps {
  titulo: string;
  descricao: string;
  rotulo?: string;
  textoConfirmar: string;
  critico?: boolean;
  aviso?: ReactNode;
  children?: ReactNode;
  /** Bloqueia a confirmação enquanto outros campos do diálogo estiverem inválidos. */
  invalido?: boolean;
  aoFechar: () => void;
  aoConfirmar: (texto: string) => Promise<void>;
}

/** Ação financeira com justificativa obrigatória (mínimo de 10 caracteres), registrada no histórico. */
export function DialogoJustificativa({ titulo, descricao, rotulo = 'Justificativa', textoConfirmar, critico, aviso, children, invalido, aoFechar, aoConfirmar }: DialogoJustificativaProps) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const confirmar = async () => {
    setEnviando(true);
    setErro(null);
    try {
      await aoConfirmar(texto.trim());
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={titulo}
      descricao={descricao}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" variante={critico ? 'critico' : 'primario'} onClick={() => void confirmar()} disabled={texto.trim().length < 10 || invalido} carregando={enviando}>
            {textoConfirmar}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {children}
        <AreaTexto tamanho="admin" rotulo={rotulo} value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={500} obrigatorio ajuda="Ao menos 10 caracteres. Fica no histórico financeiro e no registro de operações." />
        {aviso}
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível concluir" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

/** Converte "120,50" em 12050 centavos. Texto inválido vira null. */
export function centavosDoTexto(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (!/^\d{1,7}([.,]\d{1,2})?$/.test(limpo)) return null;
  const [inteiro = '0', fracao = ''] = limpo.replace('.', ',').split(',');
  return Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
}

export const textoDeCentavos = (c: number) => (c / 100).toFixed(2).replace('.', ',');
