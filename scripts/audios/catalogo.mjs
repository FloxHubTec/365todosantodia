// Onde cada roteiro entra no app, pelo prefixo do ID.
// Categorias são procuradas pelo módulo e pelo slug, nunca por ID fixo (RN-03.4).

const BEM_ESTAR = {
  AUT: 'autoestima', IDE: 'identidade', AUC: 'autoconhecimento', REL: 'relacionamentos', ANS: 'ansiedade',
  LIM: 'limites-saudaveis', CUL: 'culpa', PER: 'perdao', SOL: 'solidao', CAN: 'cansaco-emocional', REC: 'recomecos',
};
const PAUSA = { REL: 'relacionamentos', SOL: 'solidao', FE: 'fe', ANS: 'ansiedade', CAN: 'cansaco', REC: 'recomecos' };

/** Ano de cada mês do lançamento: dezembro de 2026 e janeiro de 2027. */
const anoDoMes = (mes) => (Number(mes) >= 7 ? 2026 : 2027);

/**
 * Dados de cadastro de um roteiro. Tudo entra como rascunho: a equipe
 * revisa, ouve e publica pelo painel, como qualquer outro conteúdo.
 */
export function destinoDoRoteiro(id) {
  const [prefixo, sufixo = ''] = id.split('-');
  const tema = sufixo;
  if (prefixo === 'BE' && BEM_ESTAR[tema]) return { modulo: 'mente', slug: BEM_ESTAR[tema], bibliotecas: ['audios'] };
  if (prefixo === 'PA' && PAUSA[tema]) return { modulo: 'pausa', slug: PAUSA[tema], bibliotecas: [] };
  if (prefixo === 'OR' || id === 'FM-ORA') return { modulo: 'espiritualidade', slug: 'oracoes', bibliotecas: ['audios'] };
  // Jornada dos primeiros 30 dias: etapas de uma coleção com liberação diária a partir do início da pessoa.
  if (prefixo === 'JD') return { modulo: 'espiritualidade', slug: 'leituras-e-reflexoes', bibliotecas: [], somenteEmColecao: true, classificacaoTemporal: 'sequencial' };
  if (prefixo === 'FM') return { modulo: 'mente', slug: 'autoconhecimento', bibliotecas: [], somenteEmColecao: true, classificacaoTemporal: 'sequencial' };
  if (prefixo === 'AD') {
    const mes = sufixo.slice(0, 2);
    const dia = sufixo.slice(2, 4);
    return {
      modulo: 'espiritualidade',
      slug: 'leituras-e-reflexoes',
      bibliotecas: ['audios'],
      espacos: ['audio_do_dia'],
      classificacaoTemporal: 'data_especifica',
      dataEspecifica: `${anoDoMes(mes)}-${mes}-${dia}`,
    };
  }
  // Boas-vindas, Evangelho e Homilia: conteúdo espiritual; a equipe liga ao módulo certo no painel.
  return { modulo: 'espiritualidade', slug: 'conteudos-espirituais', bibliotecas: ['audios'] };
}
