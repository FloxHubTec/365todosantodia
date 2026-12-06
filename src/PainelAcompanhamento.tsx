/**
 * Painel provisório de acompanhamento do desenvolvimento.
 * Não faz parte do produto: será substituído pela fundação do frontend no PROMPT 03.
 * Lê a documentação diretamente (fonte oficial), sem duplicar dados.
 */
import roadmap from '../docs/ROADMAP.md?raw';
import status from '../docs/STATUS_DO_PROJETO.md?raw';
import logo from '../referencias/logotipo/logotipo-dourado-365-todo-santo-dia.png';

type Linha = string[];

function linhasDaTabela(md: string, cabecalho: string): Linha[] {
  const linhas = md.split('\n');
  const inicio = linhas.findIndex((l) => l.startsWith(`| ${cabecalho}`));
  if (inicio < 0) return [];
  const resultado: Linha[] = [];
  for (const l of linhas.slice(inicio + 2)) {
    if (!l.startsWith('|')) break;
    resultado.push(l.split('|').slice(1, -1).map((c) => c.trim().replace(/\*\*/g, '')));
  }
  return resultado;
}

const cores = { verde: '#0f2a1d', verdeClaro: '#1c3d2c', dourado: '#c9a85c', texto: '#f3efe4' };

export function PainelAcompanhamento() {
  const prompts = linhasDaTabela(roadmap, 'Prompt');
  const situacao = linhasDaTabela(status, 'Item');

  return (
    <main
      style={{
        minHeight: '100vh',
        background: cores.verde,
        color: cores.texto,
        fontFamily: 'system-ui, sans-serif',
        padding: '2rem 1rem',
      }}
    >
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '2rem' }}>
          <img src={logo} alt="Logotipo 365 Todo Santo Dia" width={96} height={96} style={{ borderRadius: '50%' }} />
          <div>
            <h1 style={{ fontFamily: 'Georgia, serif', color: cores.dourado, margin: 0, fontSize: '1.75rem' }}>
              Acompanhamento do desenvolvimento
            </h1>
            <p style={{ margin: '0.25rem 0 0', opacity: 0.8 }}>
              Painel provisório. O aplicativo começa a ser construído no PROMPT 03.
            </p>
          </div>
        </header>

        <section aria-labelledby="titulo-situacao" style={{ marginBottom: '2rem' }}>
          <h2 id="titulo-situacao" style={{ color: cores.dourado, fontSize: '1.25rem' }}>Situação</h2>
          <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '0.5rem 1.5rem', margin: 0 }}>
            {situacao.map(([item, valor]) => (
              <div key={item} style={{ display: 'contents' }}>
                <dt style={{ opacity: 0.75 }}>{item}</dt>
                <dd style={{ margin: 0 }}>{valor}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="titulo-roadmap">
          <h2 id="titulo-roadmap" style={{ color: cores.dourado, fontSize: '1.25rem' }}>Etapas da Fase 1</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', color: cores.dourado }}>
                <th style={{ padding: '0.5rem' }}>Etapa</th>
                <th style={{ padding: '0.5rem' }}>Escopo</th>
                <th style={{ padding: '0.5rem' }}>Situação</th>
              </tr>
            </thead>
            <tbody>
              {prompts.map(([numero, escopo, , situacaoEtapa]) => (
                <tr key={numero} style={{ borderTop: `1px solid ${cores.verdeClaro}` }}>
                  <td style={{ padding: '0.5rem' }}>{numero}</td>
                  <td style={{ padding: '0.5rem' }}>{escopo}</td>
                  <td style={{ padding: '0.5rem', whiteSpace: 'nowrap' }}>{situacaoEtapa}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
