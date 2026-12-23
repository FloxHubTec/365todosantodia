import type { ReactNode } from 'react';
import { DATA_DOCUMENTOS, DOCUMENTOS, type TipoDocumento } from './documentos';

/** Transforma **negrito** e [texto](link) em elementos. */
function comMarcacao(texto: string): ReactNode[] {
  return texto.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((parte, i) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(parte);
    if (link) {
      const [, rotulo, endereco = ''] = link;
      const externo = endereco.startsWith('https:');
      return (
        <a
          key={i}
          href={endereco}
          {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="break-words rounded-pequeno font-semibold text-link underline underline-offset-4 foco-visivel"
        >
          {rotulo}
        </a>
      );
    }
    if (parte.startsWith('**')) return <strong key={i}>{parte.slice(2, -2)}</strong>;
    return parte;
  });
}

export function ConteudoDocumento({ tipo, nivelSecao = 2 }: { tipo: TipoDocumento; nivelSecao?: 2 | 3 }) {
  const documento = DOCUMENTOS[tipo];
  const Titulo = `h${nivelSecao}` as const;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-texto-secundario">
        Versão {documento.versao}, de {DATA_DOCUMENTOS}
      </p>
      <p className="max-w-leitura text-texto-secundario">{documento.introducao}</p>
      {documento.secoes.map((s) => (
        <section key={s.titulo} className="flex flex-col gap-2">
          <Titulo className="text-titulo-item font-semibold">{s.titulo}</Titulo>
          {s.blocos.map((bloco, i) =>
            typeof bloco === 'string' ? (
              <p key={i} className="max-w-leitura text-texto-secundario">
                {comMarcacao(bloco)}
              </p>
            ) : (
              <ul key={i} className="flex max-w-leitura list-disc flex-col gap-2 pl-5 text-texto-secundario">
                {bloco.map((item) => (
                  <li key={item}>{comMarcacao(item)}</li>
                ))}
              </ul>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
