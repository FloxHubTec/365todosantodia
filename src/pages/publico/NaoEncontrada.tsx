import { MapPinOff } from 'lucide-react';
import { BotaoLink } from '@/components/ui/Botao';
import { EstadoVazio } from '@/components/ui/Estados';
import { useSessao } from '@/contexts/SessaoContext';
import { INICIO_POR_PERFIL } from '@/routes/destinos';

/** A80 e equivalentes dos painéis: página inexistente. */
export function NaoEncontrada({ variante = 'app' }: { variante?: 'app' | 'admin' }) {
  const { sessao } = useSessao();
  const inicio = sessao ? INICIO_POR_PERFIL[sessao.perfil] : '/';
  return (
    <EstadoVazio
      nivelTitulo={1}
      icone={MapPinOff}
      titulo="Não encontramos esta página"
      descricao="O endereço pode ter mudado ou estar incompleto."
      acao={
        <BotaoLink to={inicio} tamanho={variante === 'app' ? 'app' : 'admin'}>
          {variante === 'app' ? 'Voltar ao início' : 'Voltar ao painel'}
        </BotaoLink>
      }
    />
  );
}

export default function NaoEncontradaPublica() {
  return (
    <main id="conteudo" className="flex min-h-dvh items-center justify-center p-6">
      <NaoEncontrada />
    </main>
  );
}
