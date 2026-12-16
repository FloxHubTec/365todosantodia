/**
 * Verifica a separação dos ambientes, sem ler ou mostrar valores.
 *
 * Regra: o .env da raiz contém só VITE_* (público); o .env.local do servidor
 * contém só variáveis privadas, nunca VITE_*.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const raiz = process.cwd();
const arquivos = [
  { caminho: resolve(raiz, '.env'), dono: 'navegador', permitido: /^VITE_/ },
  { caminho: resolve(raiz, 'servidor', '.env.local'), dono: 'servidor', permitido: /^(?!VITE_)/ },
];

let problemas = 0;
for (const arquivo of arquivos) {
  if (!existsSync(arquivo.caminho)) {
    console.error(`${arquivo.dono}: arquivo ausente (${arquivo.caminho}).`);
    problemas++;
    continue;
  }
  const texto = readFileSync(arquivo.caminho, 'utf8');
  const chaves = texto
    .split(/\r?\n/)
    .map((linha) => linha.match(/^([A-Z0-9_]+)=/)?.[1])
    .filter(Boolean);
  const invalidas = chaves.filter((chave) => !arquivo.permitido.test(chave));
  console.log(`${arquivo.dono}: ${chaves.length} variáveis, ${invalidas.length} fora do escopo.`);
  if (invalidas.length) {
    console.error(`  Fora do escopo: ${invalidas.join(', ')}`);
    problemas++;
  }
}

if (problemas) process.exit(1);
console.log('Ambientes separados corretamente.');
