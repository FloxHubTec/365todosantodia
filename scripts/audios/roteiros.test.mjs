import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caracteresCobrados, duracaoEstimada, impressaoDigital, lerRoteiros, paraNarracao, uuidEstavel } from './roteiros.mjs';
import { destinoDoRoteiro } from './catalogo.mjs';

const exemplo = `# Lote

Rascunhos para aprovação.

---

## AD-1225 · 25/12 (sexta) · Natal

Feliz Natal. [pausa]

Deus escolheu o pequeno. [pausa longa]

Pergunta da aula: isto não é narrado.

---

## BE-ANS-01 · Bem estar · Ansiedade · Volte para hoje
Duração alvo: 2:00

Respire. **Devagar.** [pausa]
`;

test('separa os roteiros e ignora metadados', () => {
  const [natal, ansiedade] = lerRoteiros(exemplo);
  assert.equal(natal.id, 'AD-1225');
  assert.equal(natal.titulo, 'Natal');
  assert.ok(!natal.texto.includes('Pergunta da aula'));
  assert.equal(ansiedade.titulo, 'Volte para hoje');
  assert.equal(ansiedade.texto, 'Respire. Devagar. [pausa]');
});

test('converte pausas e conta só o texto falado', () => {
  assert.equal(paraNarracao('Oi. [pausa] Tudo bem? [pausa longa]'), 'Oi. <break time="1.5s" /> Tudo bem? <break time="3.0s" />');
  assert.equal(caracteresCobrados('Oi. [pausa] Tudo bem?'), 'Oi.  Tudo bem?'.length);
  assert.equal(duracaoEstimada('[pausa] [pausa longa]'), 5);
});

test('mesmo texto e mesma voz dão a mesma impressão, para não gerar duas vezes', () => {
  const base = { texto: 'Oi.', vozId: 'v', modelo: 'm', ajustes: { a: 1 } };
  assert.equal(impressaoDigital(base), impressaoDigital({ ...base }));
  assert.notEqual(impressaoDigital(base), impressaoDigital({ ...base, texto: 'Olá.' }));
  assert.notEqual(impressaoDigital(base), impressaoDigital({ ...base, vozId: 'outra' }));
});

test('identificador estável no formato UUID', () => {
  assert.equal(uuidEstavel('x'), uuidEstavel('x'));
  assert.match(uuidEstavel('x'), /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('destino no app pelo prefixo do roteiro', () => {
  assert.deepEqual(destinoDoRoteiro('AD-0101').dataEspecifica, '2027-01-01');
  assert.equal(destinoDoRoteiro('AD-1225').dataEspecifica, '2026-12-25');
  assert.deepEqual(destinoDoRoteiro('AD-1225').espacos, ['audio_do_dia']);
  assert.equal(destinoDoRoteiro('BE-LIM-01').slug, 'limites-saudaveis');
  assert.equal(destinoDoRoteiro('PA-CAN-01').slug, 'cansaco');
  assert.equal(destinoDoRoteiro('FM-ORA').slug, 'oracoes');
  assert.equal(destinoDoRoteiro('FM-T03').somenteEmColecao, true);
});
