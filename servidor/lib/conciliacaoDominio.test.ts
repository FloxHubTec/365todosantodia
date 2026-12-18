import { describe, expect, it } from 'vitest';
import { ocorrenciasDe, registrosExternosDe, type LinhaConciliacao, type RegistroExternoDoServidor } from './conciliacaoDominio';

const primeiro = (lista: RegistroExternoDoServidor[]): RegistroExternoDoServidor => {
  const [registro] = lista;
  if (!registro) throw new Error('esperava um registro externo');
  return registro;
};

const linha = (dados: Partial<LinhaConciliacao> = {}): LinhaConciliacao => ({
  id: 'reg-1',
  id_externo: 'pay_1',
  parcela: 1,
  valor_centavos: 10000,
  liquidacao_centavos: null,
  tarifa_centavos: 349,
  situacao_externa: 'RECEIVED',
  divergencia: null,
  conciliado_em: '2026-12-18T12:00:00.000Z',
  ...dados,
});

const vinculos = () => new Map([['pay_1', 'pg-1']]);
const assinantes = () => new Map([['pg-1', 'ass-1']]);

describe('registro externo da conciliação', () => {
  it('liga a parcela ao pagamento interno e calcula o líquido pela tarifa', () => {
    const r = primeiro(registrosExternosDe([linha()], vinculos()));
    expect(r).toMatchObject({
      id: 'reg-1',
      pagamentoId: 'pg-1',
      parcela: 1,
      valorBrutoCentavos: 10000,
      tarifaCentavos: 349,
      valorLiquidoCentavos: 9651,
      liquidacaoPrevista: '2026-12-18',
      liquidadoEm: null,
    });
  });

  it('marca como liquidado só quando o provedor informou o valor liquidado', () => {
    const r = primeiro(registrosExternosDe([linha({ liquidacao_centavos: 9600 })], vinculos()));
    expect(r.valorLiquidoCentavos).toBe(9600);
    expect(r.liquidadoEm).toBe('2026-12-18');
  });

  it('sem vínculo, mantém o identificador do provedor em vez de descartar a linha', () => {
    const r = primeiro(registrosExternosDe([linha({ id_externo: 'pay_sem_vinculo' })], vinculos()));
    expect(r.pagamentoId).toBe('pay_sem_vinculo');
  });
});

describe('ocorrências da conciliação', () => {
  it('não transforma recebimento normal em ocorrência', () => {
    expect(ocorrenciasDe([linha()], vinculos(), assinantes())).toEqual([]);
  });

  it('traduz estorno e chargeback com pagamento e assinante', () => {
    const lista = ocorrenciasDe(
      [linha({ situacao_externa: 'REFUNDED' }), linha({ id: 'reg-2', situacao_externa: 'CHARGEBACK_REQUESTED', valor_centavos: 5000 })],
      vinculos(),
      assinantes(),
    );
    expect(lista).toHaveLength(2);
    expect(lista[0]).toMatchObject({ tipo: 'estorno', pagamentoId: 'pg-1', assinanteId: 'ass-1', situacao: 'registrado' });
    expect(lista[1]).toMatchObject({ tipo: 'chargeback', valorCentavos: 5000, situacao: 'em_contestacao' });
  });

  it('descarta a ocorrência sem vínculo de pagamento ou assinante', () => {
    expect(ocorrenciasDe([linha({ situacao_externa: 'REFUNDED' })], new Map(), new Map())).toEqual([]);
  });
});
