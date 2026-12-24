import { describe, expect, it } from 'vitest';
import { dataRecife, enderecosDoCalendario, extrairEvangelho } from './liturgia';

// Estrutura mínima da página da liturgia diária (texto fictício, sem conteúdo da fonte).
const PAGINA = `
<h1 class="entry-title"> 4&ordf; Semana do Advento | Ter&ccedil;a-feira </h1>
<a href="https://liturgia.cancaonova.com/pb/liturgia/dia-x/?sDia=22&sMes=12&sAno=2026">22</a>
<div id="liturgia-1" class="tab-pane active"><p>Primeira Leitura (Is 1,1)</p><p>Texto da leitura.</p></div>
<div id="liturgia-2" class="tab-pane"><p>Evangelho <strong>(Lc 1,46-56)</strong></p>
<p><div class="embeds-audio"><iframe src="x"></iframe></div></p>
<p>&mdash; Gl&oacute;ria a v&oacute;s, Senhor.</p>
<p>Naquele tempo, <strong>46</strong> Maria disse: &quot;Exemplo&quot; &mdash; e seguiu,<strong>&nbsp;47</strong>&nbsp;em paz.</p>
<p> — Palavra da Salvação.</p></div>
</div>`;

describe('liturgia diária', () => {
  it('extrai título, referência e texto do Evangelho sem travessões nem números de versículo', () => {
    const r = extrairEvangelho(PAGINA);
    expect(r).toEqual({
      titulo: '4ª Semana do Advento | Terça-feira',
      referencia: 'Lc 1,46-56',
      texto: ['Glória a vós, Senhor.', 'Naquele tempo, Maria disse: "Exemplo", e seguiu, em paz.', 'Palavra da Salvação.'],
    });
    expect(r?.texto.join(' ')).not.toMatch(/[—–]/);
  });

  it('devolve null quando a página não tem Evangelho', () => {
    expect(extrairEvangelho('<div id="liturgia-1" class="tab-pane"><p>Salmo</p></div>')).toBeNull();
  });

  it('lê os endereços do calendário por data', () => {
    expect(enderecosDoCalendario(PAGINA).get('2026-12-22')).toContain('sDia=22');
  });

  it('calcula a data no fuso de Recife', () => {
    expect(dataRecife(0, new Date('2026-12-21T02:00:00Z'))).toBe('2026-12-20');
  });
});
