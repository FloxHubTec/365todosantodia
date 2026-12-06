import { useNavigate } from 'react-router';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { EditorFoto } from '@/features/perfil/EditorFoto';

/** A05 Foto do perfil, logo após criar a conta. Opcional. */
export function CadastroFoto() {
  const navegar = useNavigate();
  return (
    <>
      <CabecalhoPagina sobretitulo="Conta criada" titulo="Sua foto no perfil" descricao="Escolha uma foto sua. Ela é opcional e você pode trocar quando quiser." />
      <EditorFoto textoConcluir="Salvar foto e continuar" textoSemFoto="Continuar sem foto" aoConcluir={() => void navegar('/tutorial', { replace: true })} />
    </>
  );
}
