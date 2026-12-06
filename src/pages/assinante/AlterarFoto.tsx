import { useNavigate } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { EditorFoto } from '@/features/perfil/EditorFoto';

/** Trocar ou remover a foto a partir do Perfil (mesmo editor do cadastro). */
export function AlterarFoto() {
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil" />} titulo="Minha foto" descricao="A foto aparece no seu perfil. Use sempre uma foto sua." />
      <EditorFoto
        textoConcluir="Salvar foto"
        textoSemFoto="Salvar sem foto"
        aoConcluir={() => {
          mostrar({ tom: 'sucesso', mensagem: 'Perfil atualizado.' });
          void navegar('/app/perfil', { replace: true });
        }}
      />
    </>
  );
}
