/**
 * Gera os PDFs de DEMONSTRAÇÃO do PROMPT 06 sem nenhuma biblioteca: o arquivo é escrito à
 * mão no formato PDF 1.4, com a fonte Helvetica embutida no leitor e codificação WinAnsi
 * (acentos do português). Textos próprios da equipe, marcados como demonstração.
 * Uso: node scripts/gerar-materiais-demo.mjs   (grava em public/midias-demo/)
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const PASTA = 'public/midias-demo';

const MATERIAIS = [
  {
    arquivo: 'ebook-oracao-pessoal-demo.pdf',
    titulo: 'Pequeno guia de oração pessoal',
    paginas: [
      ['Material de demonstração', 'Este e-book foi escrito pela equipe do aplicativo para a homologação. Ele mostra como um livro digital aparece no 365 Todo Santo Dia. Os materiais oficiais substituem este arquivo.'],
      ['1. Um lugar e um horário', 'A oração pessoal fica mais fácil quando tem um lugar e um horário. Não precisa ser um lugar especial. Pode ser uma cadeira perto da janela, cinco minutos antes do café.', 'Escolha um momento possível para a sua rotina de hoje, não para a rotina ideal.'],
      ['2. Começar pelo silêncio', 'Antes de falar, fique um pouco em silêncio. Respire com calma e perceba como você está.', 'O silêncio não é tempo perdido. É o espaço onde a oração começa.'],
      ['3. Falar com sinceridade', 'Diga a Deus o que está no seu coração, com as suas palavras. Agradeça, peça, entregue.', 'Não existe frase certa. Existe a verdade de quem reza.'],
      ['4. Ouvir', 'Leia um trecho curto do Evangelho ou de um texto que ajude você a rezar. Volte à frase que mais tocou você.', 'Pergunte: o que esta palavra diz para a minha vida hoje?'],
      ['5. Levar para o dia', 'Termine com um pequeno propósito: um gesto de paciência, uma ligação, um pedido de perdão.', 'A oração continua no jeito como vivemos o resto do dia.'],
    ],
  },
  {
    arquivo: 'ficha-planejar-semana-demo.pdf',
    titulo: 'Ficha: planejar a semana com calma',
    paginas: [
      ['Material de demonstração', 'Ficha prática escrita pela equipe do aplicativo para a homologação.', 'Use com calma, no domingo à noite ou na segunda pela manhã.'],
      ['Perguntas para a semana', '1. Quais são os três compromissos que não posso esquecer?', '2. Onde cabe um tempo de descanso?', '3. Com quem quero conversar com mais atenção?', '4. Qual pequeno hábito quero cuidar?', '5. O que posso deixar para depois sem culpa?'],
    ],
  },
];

/** WinAnsi cobre os acentos do português; parênteses e barra são escapados. */
function textoPdf(texto) {
  const latin1 = Buffer.from(texto, 'latin1').toString('latin1');
  return `(${latin1.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')})`;
}

function quebrar(texto, limite = 70) {
  const linhas = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    if ((atual + ' ' + palavra).trim().length > limite) {
      linhas.push(atual.trim());
      atual = palavra;
    } else atual += ` ${palavra}`;
  }
  if (atual.trim()) linhas.push(atual.trim());
  return linhas;
}

function gerarPdf({ titulo, paginas }) {
  const objetos = [];
  const adicionar = (conteudo) => objetos.push(conteudo) && objetos.length;
  const catalogo = adicionar(null);
  const raizPaginas = adicionar(null);
  const fonte = adicionar('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fonteNegrito = adicionar('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const idsPaginas = paginas.map(([cabecalho, ...paragrafos], i) => {
    const comandos = ['BT', '/F2 20 Tf', '56 770 Td', `${textoPdf(cabecalho)} Tj`, '/F1 13 Tf', '0 -34 Td'];
    for (const p of paragrafos) {
      for (const linha of quebrar(p)) comandos.push(`${textoPdf(linha)} Tj`, '0 -19 Td');
      comandos.push('0 -10 Td');
    }
    comandos.push('ET', 'BT', '/F1 10 Tf', '56 40 Td', `${textoPdf(`${titulo} · página ${i + 1} de ${paginas.length}`)} Tj`, 'ET');
    const fluxo = Buffer.from(comandos.join('\n'), 'latin1');
    const conteudo = adicionar(`<< /Length ${fluxo.length} >>\nstream\n${fluxo.toString('latin1')}\nendstream`);
    return adicionar(`<< /Type /Page /Parent ${raizPaginas} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fonte} 0 R /F2 ${fonteNegrito} 0 R >> >> /Contents ${conteudo} 0 R >>`);
  });
  objetos[catalogo - 1] = `<< /Type /Catalog /Pages ${raizPaginas} 0 R >>`;
  objetos[raizPaginas - 1] = `<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(' ')}] /Count ${idsPaginas.length} >>`;
  const info = adicionar(`<< /Title ${textoPdf(titulo)} /Producer (365 Todo Santo Dia, demonstracao) >>`);

  let saida = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const posicoes = [];
  objetos.forEach((obj, i) => {
    posicoes.push(Buffer.byteLength(saida, 'latin1'));
    saida += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const inicioXref = Buffer.byteLength(saida, 'latin1');
  saida += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const p of posicoes) saida += `${String(p).padStart(10, '0')} 00000 n \n`;
  saida += `trailer\n<< /Size ${objetos.length + 1} /Root ${catalogo} 0 R /Info ${info} 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`;
  return Buffer.from(saida, 'latin1');
}

mkdirSync(PASTA, { recursive: true });
for (const m of MATERIAIS) {
  const pdf = gerarPdf(m);
  writeFileSync(`${PASTA}/${m.arquivo}`, pdf);
  console.log(m.arquivo, pdf.length, 'bytes', m.paginas.length, 'páginas');
}
