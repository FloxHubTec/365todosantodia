/**
 * Regras puras da Central de Logs e Auditoria (PROMPT 14, seções 18 a 21). Classifica, filtra e
 * organiza eventos; nunca altera nem apaga nenhum. Detalhes trazem só o que foi feito, por quem e
 * em quê: nunca senha, token, dado de cartão, diário ou registro emocional.
 */
import { MODULOS } from '@/config/modulos';
import type { CategoriaAuditoria, DataCivil, EventoAuditoria, ModuloChave, OrigemAuditoria, RegistroAdministrativo, ResultadoAuditoria } from '@/types';
import { dataCivil, formatarHora } from './formatacao';

export const CATEGORIAS_AUDITORIA: Record<CategoriaAuditoria, string> = {
  autenticacao: 'Autenticação',
  sessao: 'Sessão',
  acesso: 'Acesso',
  navegacao: 'Navegação',
  conteudos: 'Conteúdos',
  distribuicao: 'Distribuição',
  administrativa: 'Operações administrativas',
  permissoes: 'Alterações de permissões',
  publicacoes: 'Publicações',
  financeiro: 'Operações financeiras',
  beneficiarios: 'Beneficiários',
  split: 'Split',
  saques: 'Saques',
  automacoes: 'Automações',
  exportacoes: 'Exportações',
  suporte: 'Suporte',
  integracoes: 'Integrações',
  erros: 'Erros',
  sincronizacao: 'Sincronização',
};

export const ROTULO_RESULTADO: Record<ResultadoAuditoria, string> = { sucesso: 'Concluído', negado: 'Negado', falha: 'Falhou' };
export const TOM_RESULTADO: Record<ResultadoAuditoria, 'sucesso' | 'atencao' | 'erro'> = { sucesso: 'sucesso', negado: 'atencao', falha: 'erro' };
export const ROTULO_ORIGEM: Record<OrigemAuditoria, string> = { aplicativo: 'Aplicativo', administracao_365: 'Administração 365', adm_master: 'ADM Master', sistema: 'Sistema' };

const FINANCEIROS: ModuloChave[] = ['financeiro', 'vendas', 'transacoes', 'recebimentos', 'tarifas', 'reembolsos', 'conciliacao', 'cupons', 'ajustes_financeiros', 'distribuicao_financeira', 'carteira'];
const EDITORIAIS: ModuloChave[] = ['conteudos', 'jornadas', 'categorias', 'midias', 'autores', 'audios_diarios', 'perguntas_diario', 'modelos_planner', 'areas_app', 'institucional', 'editorial'];
const PUBLICACAO = ['publicar', 'despublicar', 'agendar', 'arquivar', 'aprovar'];

/** Categoria de um registro de operação. Exportação vence o módulo; publicação vence o conteúdo. */
export function categoriaDaOperacao(modulo: ModuloChave, acao: string, alvoTipo: RegistroAdministrativo['alvo']['tipo']): CategoriaAuditoria {
  if (acao === 'exportar' || alvoTipo === 'exportacao') return 'exportacoes';
  if (modulo === 'saques') return 'saques';
  if (modulo === 'split') return alvoTipo === 'beneficiario' ? 'beneficiarios' : 'split';
  if (modulo === 'integracoes') return 'integracoes';
  if (modulo === 'governanca') return 'permissoes';
  if (modulo === 'suporte') return 'suporte';
  if (modulo === 'acessos') return 'acesso';
  if (modulo === 'distribuicao' || modulo === 'config_distribuicao') return 'distribuicao';
  if (modulo === 'automacoes' || modulo === 'notificacoes' || modulo === 'marketing') return 'automacoes';
  if (FINANCEIROS.includes(modulo)) return 'financeiro';
  if (EDITORIAIS.includes(modulo)) return PUBLICACAO.includes(acao) ? 'publicacoes' : 'conteudos';
  return 'administrativa';
}

/** Registro de operação visto como evento de auditoria. Mesmo identificador, nada é copiado à parte. */
export function eventoDaOperacao(r: RegistroAdministrativo, numeroDoAssinante: (id: string) => string | null = () => null): EventoAuditoria {
  return {
    id: r.id,
    categoria: categoriaDaOperacao(r.modulo, r.acao, r.alvo.tipo),
    acao: r.acao,
    em: r.em,
    responsavel: { id: r.autor.id, nome: r.autor.nome, perfil: r.autor.perfil },
    modulo: r.modulo,
    recurso: { tipo: r.alvo.tipo, id: r.alvo.id, rotulo: r.alvo.tipo === 'assinante' ? (r.alvo.id ? (numeroDoAssinante(r.alvo.id) ?? 'Assinante') : 'Assinante') : r.alvo.rotulo },
    resultado: 'sucesso',
    correlacao: null,
    origem: r.autor.perfil === 'master' ? 'adm_master' : 'administracao_365',
    contexto: null,
    assinanteNumero: r.alvo.tipo === 'assinante' && r.alvo.id ? numeroDoAssinante(r.alvo.id) : null,
    chamadoId: r.alvo.tipo === 'chamado' ? r.alvo.id : null,
    detalhe: r.detalhe,
    demonstracao: false,
  };
}

export interface FiltroAuditoria {
  /** Nome ou identificador de quem fez (usuário ou administrador). */
  responsavel?: string;
  numero?: string;
  de?: DataCivil | null;
  ate?: DataCivil | null;
  /** HH:MM, no horário de Recife. */
  horaDe?: string | null;
  horaAte?: string | null;
  categoria?: CategoriaAuditoria | null;
  modulo?: ModuloChave | null;
  acao?: string | null;
  resultado?: ResultadoAuditoria | null;
  dispositivo?: 'celular' | 'tablet' | 'computador' | null;
  correlacao?: string | null;
  chamado?: string | null;
  origem?: OrigemAuditoria | null;
}

const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Mais recentes primeiro. Filtro vazio devolve tudo. */
export function filtrarEventos(lista: EventoAuditoria[], f: FiltroAuditoria): EventoAuditoria[] {
  const quem = f.responsavel ? normalizar(f.responsavel) : '';
  const numero = f.numero ? normalizar(f.numero) : '';
  return lista
    .filter((e) => {
      const dia = dataCivil(new Date(e.em));
      const hora = formatarHora(e.em);
      if (quem && !normalizar(e.responsavel.nome).includes(quem) && normalizar(e.responsavel.id ?? '') !== quem) return false;
      if (numero && !normalizar(e.assinanteNumero ?? '').includes(numero)) return false;
      if (f.de && dia < f.de) return false;
      if (f.ate && dia > f.ate) return false;
      if (f.horaDe && hora < f.horaDe) return false;
      if (f.horaAte && hora > f.horaAte) return false;
      if (f.categoria && e.categoria !== f.categoria) return false;
      if (f.modulo && e.modulo !== f.modulo) return false;
      if (f.acao && !normalizar(e.acao).includes(normalizar(f.acao))) return false;
      if (f.resultado && e.resultado !== f.resultado) return false;
      if (f.dispositivo && e.contexto?.dispositivo !== f.dispositivo) return false;
      if (f.correlacao && e.correlacao !== f.correlacao.trim()) return false;
      if (f.chamado && e.chamadoId !== f.chamado.trim()) return false;
      if (f.origem && e.origem !== f.origem) return false;
      return true;
    })
    .sort((a, b) => b.em.localeCompare(a.em) || a.id.localeCompare(b.id));
}

/** Atividades de uma pessoa em ordem cronológica (C25). */
export const linhaDoTempo = (lista: EventoAuditoria[], responsavelId: string) => lista.filter((e) => e.responsavel.id === responsavelId).sort((a, b) => a.em.localeCompare(b.em) || a.id.localeCompare(b.id));

export function contarPorCategoria(lista: EventoAuditoria[]): Array<{ categoria: CategoriaAuditoria; nome: string; quantidade: number }> {
  return (Object.keys(CATEGORIAS_AUDITORIA) as CategoriaAuditoria[]).map((c) => ({ categoria: c, nome: CATEGORIAS_AUDITORIA[c], quantidade: lista.filter((e) => e.categoria === c).length }));
}

export const nomeDoModulo = (m: ModuloChave | null) => (m ? MODULOS[m].nome : 'Sem módulo');

/** Palavras que indicam dado proibido em um detalhe de log. Usado nos testes e na gravação. */
const PROIBIDOS = /(senha\s*[:=]|token\s*[:=]|secret|chave privada|n[uú]mero do cart[aã]o|cvv)/i;
export const detalheSeguro = (texto: string) => !PROIBIDOS.test(texto);
