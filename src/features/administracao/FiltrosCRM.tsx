/**
 * Filtros combináveis do CRM (PROMPT 09, seção 13). Os critérios vivem na URL e também
 * descrevem segmentos dinâmicos: o mesmo critério sempre dá a mesma lista.
 */
import { useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { Campo, Seletor } from '@/components/ui/Campo';
import type { CriteriosCRM, Etiqueta, Plano, Segmento } from '@/types';
import { contarCriterios, ETIQUETAS_CALCULADAS, PREFIXO_CALCULADA, type EtiquetaCalculada } from '@/utils/crm';
import { formatarDataCivil } from '@/utils/periodos';
import { nomeDoPlano, OPCOES_SITUACAO, ROTULOS_SITUACAO } from './comum';

const ACESSO = { ultimos_7: 'Acessou nos últimos 7 dias', ultimos_30: 'Acessou nos últimos 30 dias', sem_acesso_30: 'Sem acesso há mais de 30 dias' } as const;
const RENOVACAO = { realizada: 'Já renovou', pendente: 'Renovação pendente' } as const;
const ATENDIMENTO = { em_andamento: 'Com pedido de ajuda em andamento', sem_chamado_aberto: 'Sem pedido de ajuda em andamento' } as const;
const COMUNICACOES = { aceita: 'Aceita comunicações', nao_aceita: 'Não aceita comunicações' } as const;
const JANELAS = [0, 7, 15, 30, 60, 90] as const;
const textoJanela = (d: number) => (d === 0 ? 'Vence hoje' : `Vence em até ${d} dias`);
const opcoes = (o: Record<string, string>) => Object.entries(o).map(([valor, texto]) => ({ valor, texto }));

interface Contexto {
  planos: Plano[];
  segmentos: Segmento[];
  etiquetas: Etiqueta[];
}

/** Critério em linguagem simples, para os chips e para a descrição dos segmentos. */
export function descreverCriterios(c: CriteriosCRM, { planos, segmentos, etiquetas }: Contexto): Array<{ chave: keyof CriteriosCRM | 'cadastro' | 'contratacao' | 'vencimento'; texto: string }> {
  const itens: Array<{ chave: keyof CriteriosCRM | 'cadastro' | 'contratacao' | 'vencimento'; texto: string }> = [];
  const intervalo = (nome: string, de?: string, ate?: string) => (de && ate ? `${nome} de ${formatarDataCivil(de)} a ${formatarDataCivil(ate)}` : de ? `${nome} a partir de ${formatarDataCivil(de)}` : ate ? `${nome} até ${formatarDataCivil(ate)}` : null);
  if (c.busca) itens.push({ chave: 'busca', texto: `Busca: ${c.busca}` });
  if (c.planoId) itens.push({ chave: 'planoId', texto: `Plano ${nomeDoPlano(planos, c.planoId)}` });
  if (c.situacao) itens.push({ chave: 'situacao', texto: ROTULOS_SITUACAO[c.situacao] });
  if (c.venceEmDias !== undefined) itens.push({ chave: 'venceEmDias', texto: textoJanela(c.venceEmDias) });
  const cad = intervalo('Cadastro', c.cadastroDe, c.cadastroAte);
  if (cad) itens.push({ chave: 'cadastro', texto: cad });
  const con = intervalo('Primeira contratação', c.contratacaoDe, c.contratacaoAte);
  if (con) itens.push({ chave: 'contratacao', texto: con });
  const ven = intervalo('Vencimento', c.vencimentoDe, c.vencimentoAte);
  if (ven) itens.push({ chave: 'vencimento', texto: ven });
  if (c.acesso) itens.push({ chave: 'acesso', texto: ACESSO[c.acesso] });
  if (c.renovacao) itens.push({ chave: 'renovacao', texto: RENOVACAO[c.renovacao] });
  if (c.cancelamento !== undefined) itens.push({ chave: 'cancelamento', texto: c.cancelamento ? 'Pediu cancelamento' : 'Sem pedido de cancelamento' });
  if (c.reativacao !== undefined) itens.push({ chave: 'reativacao', texto: c.reativacao ? 'Reativou a assinatura' : 'Nunca reativou' });
  if (c.segmentoId) itens.push({ chave: 'segmentoId', texto: `Segmento ${segmentos.find((s) => s.id === c.segmentoId)?.nome ?? 'removido'}` });
  if (c.etiquetaId) itens.push({ chave: 'etiquetaId', texto: `Etiqueta ${nomeEtiqueta(c.etiquetaId, etiquetas)}` });
  if (c.atendimento) itens.push({ chave: 'atendimento', texto: ATENDIMENTO[c.atendimento] });
  if (c.comunicacoes) itens.push({ chave: 'comunicacoes', texto: COMUNICACOES[c.comunicacoes] });
  return itens;
}

export function nomeEtiqueta(id: string, etiquetas: Etiqueta[]): string {
  if (id.startsWith(PREFIXO_CALCULADA)) return ETIQUETAS_CALCULADAS[id.slice(PREFIXO_CALCULADA.length) as EtiquetaCalculada]?.nome ?? 'removida';
  return etiquetas.find((e) => e.id === id)?.nome ?? 'removida';
}

const CHAVES_DE: Record<'cadastro' | 'contratacao' | 'vencimento', Array<keyof CriteriosCRM>> = {
  cadastro: ['cadastroDe', 'cadastroAte'],
  contratacao: ['contratacaoDe', 'contratacaoAte'],
  vencimento: ['vencimentoDe', 'vencimentoAte'],
};

/** Retira um critério (chip) sem mexer nos outros. */
export function semCriterio(c: CriteriosCRM, chave: ReturnType<typeof descreverCriterios>[number]['chave']): CriteriosCRM {
  const retirar: string[] = chave in CHAVES_DE ? CHAVES_DE[chave as keyof typeof CHAVES_DE] : [chave];
  return semChaves(c, retirar);
}

/** Cópia dos critérios sem as chaves indicadas. */
export const semChaves = (c: CriteriosCRM, chaves: string[]): CriteriosCRM => Object.fromEntries(Object.entries(c).filter(([k]) => !chaves.includes(k))) as CriteriosCRM;

interface PainelProps extends Contexto {
  criterios: CriteriosCRM;
  aoMudar: (c: CriteriosCRM) => void;
  /** Esconde o filtro por segmento (ao definir o próprio segmento). */
  semSegmento?: boolean;
}

/** Chips dos critérios em uso, cada um com botão para retirar, e "Limpar filtros". */
export function CriteriosEmUso({ criterios, aoMudar, ...ctx }: Omit<PainelProps, 'semSegmento'>) {
  const itens = descreverCriterios(criterios, ctx);
  if (itens.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Filtros em uso" role="group">
      {itens.map((i) => (
        <span key={i.chave} className="inline-flex min-h-10 items-center gap-1 rounded-total border border-borda bg-superficie pl-3 text-admin-rotulo">
          {i.texto}
          <button type="button" onClick={() => aoMudar(semCriterio(criterios, i.chave))} aria-label={`Retirar filtro: ${i.texto}`} className="inline-flex size-10 items-center justify-center rounded-total foco-visivel hover:bg-fundo-secundario">
            <X aria-hidden size={16} />
          </button>
        </span>
      ))}
      <Botao tamanho="adminPequeno" variante="terciario" icone={RotateCcw} onClick={() => aoMudar({})}>
        Limpar filtros
      </Botao>
    </div>
  );
}

/** Painel recolhível com todos os critérios do CRM. */
export function PainelFiltrosCRM({ criterios, aoMudar, planos, segmentos, etiquetas, semSegmento }: PainelProps) {
  const [aberto, setAberto] = useState(false);
  const quantos = contarCriterios(criterios);
  const definir = <K extends keyof CriteriosCRM>(chave: K, valor: CriteriosCRM[K] | '') => {
    aoMudar(valor === '' || valor === undefined ? semChaves(criterios, [chave]) : { ...criterios, [chave]: valor });
  };
  const etiquetasOpcoes = [
    ...etiquetas.map((e) => ({ valor: e.id, texto: e.nome })),
    ...(Object.keys(ETIQUETAS_CALCULADAS) as EtiquetaCalculada[]).map((k) => ({ valor: `${PREFIXO_CALCULADA}${k}`, texto: `${ETIQUETAS_CALCULADAS[k].nome} (automática)` })),
  ];
  const booleano = (v: boolean | undefined) => (v === undefined ? '' : v ? 'sim' : 'nao');
  const deBooleano = (v: string) => (v === '' ? '' : v === 'sim');

  return (
    <div className="flex flex-col gap-3">
      <Botao tamanho="admin" variante="secundario" icone={SlidersHorizontal} aria-expanded={aberto} onClick={() => setAberto((a) => !a)} className="self-start">
        {aberto ? 'Fechar filtros' : quantos ? `Filtros (${quantos} em uso)` : 'Mais filtros'}
      </Botao>
      {aberto && (
        <div className="grid gap-3 rounded-grande border border-borda bg-superficie p-4 tablet:grid-cols-2 notebook:grid-cols-3">
          <Seletor tamanho="admin" rotulo="Plano" opcoes={planos.map((p) => ({ valor: p.id, texto: p.nome }))} opcaoVazia="Todos" value={criterios.planoId ?? ''} onChange={(e) => definir('planoId', e.target.value)} />
          <Seletor tamanho="admin" rotulo="Situação da assinatura" opcoes={OPCOES_SITUACAO} opcaoVazia="Todas" value={criterios.situacao ?? ''} onChange={(e) => definir('situacao', e.target.value as CriteriosCRM['situacao'] & string)} />
          <Seletor tamanho="admin" rotulo="Vencimento próximo" opcoes={JANELAS.map((d) => ({ valor: String(d), texto: textoJanela(d) }))} opcaoVazia="Qualquer data" value={criterios.venceEmDias === undefined ? '' : String(criterios.venceEmDias)} onChange={(e) => definir('venceEmDias', e.target.value === '' ? '' : (Number(e.target.value) as CriteriosCRM['venceEmDias']))} />
          <Seletor tamanho="admin" rotulo="Último acesso" opcoes={opcoes(ACESSO)} opcaoVazia="Qualquer" value={criterios.acesso ?? ''} onChange={(e) => definir('acesso', e.target.value as CriteriosCRM['acesso'] & string)} />
          <Seletor tamanho="admin" rotulo="Renovação" opcoes={opcoes(RENOVACAO)} opcaoVazia="Qualquer" value={criterios.renovacao ?? ''} onChange={(e) => definir('renovacao', e.target.value as CriteriosCRM['renovacao'] & string)} />
          <Seletor tamanho="admin" rotulo="Cancelamento" opcoes={[{ valor: 'sim', texto: 'Pediu cancelamento' }, { valor: 'nao', texto: 'Sem pedido de cancelamento' }]} opcaoVazia="Qualquer" value={booleano(criterios.cancelamento)} onChange={(e) => definir('cancelamento', deBooleano(e.target.value))} />
          <Seletor tamanho="admin" rotulo="Reativação" opcoes={[{ valor: 'sim', texto: 'Reativou a assinatura' }, { valor: 'nao', texto: 'Nunca reativou' }]} opcaoVazia="Qualquer" value={booleano(criterios.reativacao)} onChange={(e) => definir('reativacao', deBooleano(e.target.value))} />
          {!semSegmento && segmentos.length > 0 && <Seletor tamanho="admin" rotulo="Segmento" opcoes={segmentos.map((s) => ({ valor: s.id, texto: s.nome }))} opcaoVazia="Todos" value={criterios.segmentoId ?? ''} onChange={(e) => definir('segmentoId', e.target.value)} />}
          <Seletor tamanho="admin" rotulo="Etiqueta" opcoes={etiquetasOpcoes} opcaoVazia="Todas" value={criterios.etiquetaId ?? ''} onChange={(e) => definir('etiquetaId', e.target.value)} />
          <Seletor tamanho="admin" rotulo="Atendimento" opcoes={opcoes(ATENDIMENTO)} opcaoVazia="Qualquer" value={criterios.atendimento ?? ''} onChange={(e) => definir('atendimento', e.target.value as CriteriosCRM['atendimento'] & string)} />
          <Seletor tamanho="admin" rotulo="Comunicações" opcoes={opcoes(COMUNICACOES)} opcaoVazia="Qualquer" value={criterios.comunicacoes ?? ''} onChange={(e) => definir('comunicacoes', e.target.value as CriteriosCRM['comunicacoes'] & string)} />
          {(
            [
              ['cadastroDe', 'Cadastro a partir de'],
              ['cadastroAte', 'Cadastro até'],
              ['contratacaoDe', 'Primeira contratação a partir de'],
              ['contratacaoAte', 'Primeira contratação até'],
              ['vencimentoDe', 'Vencimento a partir de'],
              ['vencimentoAte', 'Vencimento até'],
            ] as const
          ).map(([chave, rotulo]) => (
            <Campo key={chave} tamanho="admin" type="date" rotulo={rotulo} value={criterios[chave] ?? ''} onChange={(e) => definir(chave, e.target.value)} />
          ))}
        </div>
      )}
    </div>
  );
}
