/**
 * Gestão de planos (PROMPT 09, seções 18 a 20). Regras puras de validação, de versão e de
 * coerência do catálogo. Preço, duração, cobrança, formas de pagamento, parcelas e benefícios
 * formam as condições comerciais: mudar qualquer um cria uma nova versão (RN-02.11). As
 * assinaturas já contratadas seguem com as condições congeladas.
 */
import { planosPagos } from './acessoInstitucional';
import type { CobrancaPlano, ItemVinculavel, MetodoPagamento, Plano, PlanoCatalogo } from '@/types';

export const LIMITES_PLANO = { mesesMaximo: 36, parcelasMaximo: 12, nomeMaximo: 40 } as const;

export const TEXTO_RENOVACAO_PADRAO: Record<CobrancaPlano, string> = {
  recorrente: 'Com a renovação automática ligada, a cobrança se repete a cada período até você desligar. Desligada, o acesso termina no vencimento.',
  unica: 'Não renova sozinho. Perto do vencimento, você escolhe se quer renovar.',
};

export type CampoComercial = 'precoCentavos' | 'meses' | 'cobranca' | 'metodos' | 'parcelasMaximas' | 'beneficios';

export const ROTULO_CAMPO: Record<CampoComercial, string> = {
  precoCentavos: 'Preço',
  meses: 'Duração',
  cobranca: 'Forma de cobrança',
  metodos: 'Formas de pagamento',
  parcelasMaximas: 'Parcelas no cartão',
  beneficios: 'Benefícios',
};

const iguais = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const metodosOrdenados = (m: MetodoPagamento[]) => [...m].sort();

/** Condições comerciais que mudaram de uma versão para outra. */
export function camposComerciaisAlterados(antes: Plano, depois: Plano): CampoComercial[] {
  const campos: CampoComercial[] = [];
  if (antes.precoCentavos !== depois.precoCentavos) campos.push('precoCentavos');
  if (antes.meses !== depois.meses) campos.push('meses');
  if (antes.cobranca !== depois.cobranca) campos.push('cobranca');
  if (!iguais(metodosOrdenados(antes.metodos), metodosOrdenados(depois.metodos))) campos.push('metodos');
  if (antes.parcelasMaximas !== depois.parcelasMaximas) campos.push('parcelasMaximas');
  if (!iguais(antes.beneficios, depois.beneficios)) campos.push('beneficios');
  return campos;
}

/** Alterar preço e condições exige `planos:aprovar`; benefícios, `planos:gerenciar`. */
export function permissaoNecessaria(campos: CampoComercial[]): Array<'aprovar' | 'gerenciar'> {
  const acoes = new Set<'aprovar' | 'gerenciar'>();
  for (const c of campos) acoes.add(c === 'beneficios' ? 'gerenciar' : 'aprovar');
  return [...acoes];
}

export type ErrosPlano = Partial<Record<'nome' | 'descricao' | 'meses' | 'precoCentavos' | 'metodos' | 'parcelasMaximas' | 'beneficios' | 'renovacao', string>>;

/** Validação do formulário, com mensagens em linguagem simples. */
export function validarPlano(p: Plano, outros: Plano[]): ErrosPlano {
  const erros: ErrosPlano = {};
  const nome = p.nome.trim();
  if (nome.length < 2) erros.nome = 'Escreva o nome do plano.';
  else if (nome.length > LIMITES_PLANO.nomeMaximo) erros.nome = `Use até ${LIMITES_PLANO.nomeMaximo} caracteres no nome.`;
  else if (outros.some((o) => o.id !== p.id && !o.arquivadoEm && o.nome.trim().toLowerCase() === nome.toLowerCase())) erros.nome = 'Já existe um plano com esse nome.';
  if (p.descricao.trim().length < 10) erros.descricao = 'Descreva o plano em uma frase curta.';
  if (!Number.isInteger(p.meses) || p.meses < 1 || p.meses > LIMITES_PLANO.mesesMaximo) erros.meses = `A duração vai de 1 a ${LIMITES_PLANO.mesesMaximo} meses.`;
  if (!Number.isInteger(p.precoCentavos) || p.precoCentavos <= 0) erros.precoCentavos = 'Informe um preço maior que zero.';
  if (p.metodos.length === 0) erros.metodos = 'Escolha ao menos uma forma de pagamento.';
  if (!Number.isInteger(p.parcelasMaximas) || p.parcelasMaximas < 1 || p.parcelasMaximas > LIMITES_PLANO.parcelasMaximo) erros.parcelasMaximas = `As parcelas vão de 1 a ${LIMITES_PLANO.parcelasMaximo}.`;
  else if (p.cobranca === 'recorrente' && p.parcelasMaximas !== 1) erros.parcelasMaximas = 'Plano com cobrança recorrente não é parcelado.';
  else if (p.parcelasMaximas > 1 && !p.metodos.includes('cartao')) erros.parcelasMaximas = 'Parcelas só existem no cartão.';
  if (p.beneficios.filter((b) => b.trim()).length === 0) erros.beneficios = 'Liste ao menos um benefício.';
  if (p.renovacao.trim().length < 10) erros.renovacao = 'Explique como funciona a renovação.';
  return erros;
}

/** Aplica a versão futura quando a data chega, guardando a anterior no histórico. */
export function aplicarVersaoFutura(registro: PlanoCatalogo, agora: Date = new Date()): PlanoCatalogo {
  const f = registro.futura;
  if (!f || Date.parse(f.aPartirDe) > agora.getTime()) return registro;
  const anterior = { versao: registro.atual.versao, plano: registro.atual, vigenteDesde: registro.atual.vigenteDesde ?? f.aPartirDe, vigenteAte: f.aPartirDe, alteradaPor: f.alteradaPor };
  return { atual: { ...f.plano, vigenteDesde: f.aPartirDe }, futura: null, versoes: [anterior, ...registro.versoes] };
}

/** Situação comercial do plano, para listas e filtros (seção 20). */
export type SituacaoComercial = 'comercializado' | 'inativo' | 'arquivado';

export const situacaoComercial = (p: Plano): SituacaoComercial => (p.arquivadoEm ? 'arquivado' : p.ativo ? 'comercializado' : 'inativo');

export const SITUACAO_COMERCIAL: Record<SituacaoComercial, { texto: string; tom: 'sucesso' | 'neutro' | 'atencao' }> = {
  comercializado: { texto: 'À venda', tom: 'sucesso' },
  inativo: { texto: 'Fora de venda', tom: 'atencao' },
  arquivado: { texto: 'Arquivado', tom: 'neutro' },
};

/** Avisos de coerência do catálogo (validação demonstrativa, seção 19). */
export function alertasDoCatalogo(planos: Plano[], itens: ItemVinculavel[]): string[] {
  const alertas: string[] = [];
  const aVenda = planos.filter((p) => situacaoComercial(p) === 'comercializado');
  if (aVenda.length === 0) alertas.push('Nenhum plano está à venda. Novas pessoas não conseguem contratar.');
  for (const item of itens) {
    const pagos = planosPagos(item.planosAutorizados);
    if (pagos.length === 0) continue;
    const algumAVenda = pagos.some((id) => aVenda.some((p) => p.id === id));
    if (!algumAVenda) alertas.push(`"${item.titulo}" só está liberado em planos fora de venda. Novas pessoas não terão acesso.`);
  }
  return alertas;
}

/** Copia um plano como nova configuração: novo id, versão 1, fora de venda até ser revisado. */
export function duplicarPlano(p: Plano, novoId: string, agora: Date = new Date()): Plano {
  return { ...p, id: novoId, nome: `${p.nome} (cópia)`.slice(0, LIMITES_PLANO.nomeMaximo), versao: 1, ativo: false, arquivadoEm: null, vigenteDesde: agora.toISOString(), beneficios: [...p.beneficios], metodos: [...p.metodos] };
}

/** "1.299,90", "49,9" ou "49" em centavos inteiros. Null quando o texto não é um valor. */
export function centavosDoTexto(texto: string): number | null {
  const limpo = texto.replace(/[R$\s]/g, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return null;
  const [inteiro = '0', fracao = ''] = limpo.replace(/\./g, '').split(',');
  return Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
}

/** Centavos no formato do campo de preço: 4990 vira "49,90". */
export const textoDeCentavos = (c: number) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
