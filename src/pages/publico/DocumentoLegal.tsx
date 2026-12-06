import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { ConteudoDocumento } from '@/features/legal/ConteudoDocumento';
import { DOCUMENTOS, type TipoDocumento } from '@/features/legal/documentos';

/** A14 Termos de uso e A15 Política de privacidade. */
export function DocumentoLegal({ tipo }: { tipo: TipoDocumento }) {
  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/boas-vindas" />} titulo={DOCUMENTOS[tipo].titulo} />
      <ConteudoDocumento tipo={tipo} />
    </>
  );
}
