import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { DOCUMENTOS, type TipoDocumento } from './documentos';

export function ConteudoDocumento({ tipo, nivelSecao = 2 }: { tipo: TipoDocumento; nivelSecao?: 2 | 3 }) {
  const documento = DOCUMENTOS[tipo];
  const Titulo = `h${nivelSecao}` as const;
  return (
    <div className="flex flex-col gap-5">
      <AvisoDemonstracao titulo="Texto de demonstração">O documento oficial ainda não foi aprovado. Versão: {documento.versao}.</AvisoDemonstracao>
      {documento.secoes.map((s) => (
        <section key={s.titulo} className="flex flex-col gap-2">
          <Titulo className="text-titulo-item font-semibold">{s.titulo}</Titulo>
          <p className="max-w-leitura text-texto-secundario">{s.texto}</p>
        </section>
      ))}
    </div>
  );
}
