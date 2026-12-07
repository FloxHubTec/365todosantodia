import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Avatar } from '@/components/ui/Avatar';
import { Botao } from '@/components/ui/Botao';
import { useSessao } from '@/contexts/SessaoContext';
import { atualizarFoto } from '@/services/assinantes';
import { mensagemDeErro } from '@/types/erros';
import { reduzirImagem, TAMANHO_MAXIMO_BYTES } from './reduzirImagem';

interface Props {
  /** Texto do botão principal quando há foto. */
  textoConcluir: string;
  /** Texto do botão principal quando não há foto. */
  textoSemFoto: string;
  aoConcluir: () => void;
}

/** Toque é o melhor indício de celular ou tablet com câmera acessível pelo navegador. */
const temCameraProvavel = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

/**
 * Foto do próprio titular (RF-004): assinante ou conta administrativa usando o app. Opcional. A câmera e a galeria só são abertas
 * quando a pessoa toca no botão; o próprio aparelho pede a permissão nesse momento.
 */
export function EditorFoto({ textoConcluir, textoSemFoto, aoConcluir }: Props) {
  const { sessao, titularId, recarregar } = useSessao();
  const galeria = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const original = sessao ? (sessao.assinante ? sessao.assinante.fotoUrl : sessao.usuario.fotoUrl) : null;
  const [foto, setFoto] = useState<string | null>(original);
  const [erro, setErro] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const nome = sessao?.assinante?.nome ?? sessao?.usuario.nome ?? '';

  const escolher = async (evento: ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;
    setErro(null);
    if (!arquivo.type.startsWith('image/')) return setErro('Escolha um arquivo de imagem, como uma foto da galeria.');
    if (arquivo.size > TAMANHO_MAXIMO_BYTES) return setErro('Esta foto é grande demais. Escolha outra ou tire uma nova.');
    setProcessando(true);
    try {
      setFoto(await reduzirImagem(arquivo));
    } catch {
      setErro('Não conseguimos abrir esta foto. Tente outra imagem.');
    } finally {
      setProcessando(false);
    }
  };

  const concluir = async () => {
    if (!titularId) return;
    if (foto === original) return aoConcluir();
    setSalvando(true);
    setErro(null);
    try {
      await atualizarFoto(titularId, foto);
      await recarregar();
      aoConcluir();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setSalvando(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3">
        <Avatar nome={nome} fotoUrl={foto} tamanho={96} />
        <p className="text-apoio text-texto-secundario" aria-live="polite">
          {processando ? 'Preparando a foto...' : foto ? 'Esta é a foto que aparece no seu perfil.' : 'Sem foto, mostramos as iniciais do seu nome.'}
        </p>
      </div>

      {erro && <Alerta tom="erro" titulo={erro} />}

      <input ref={galeria} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void escolher(e)} />
      <input ref={camera} type="file" accept="image/*" capture="user" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void escolher(e)} />

      <div className="flex flex-col gap-3">
        <Botao variante="secundario" icone={ImagePlus} larguraTotal onClick={() => galeria.current?.click()} disabled={processando || salvando}>
          {foto ? 'Trocar foto' : 'Escolher da galeria'}
        </Botao>
        {temCameraProvavel() && (
          <Botao variante="secundario" icone={Camera} larguraTotal onClick={() => camera.current?.click()} disabled={processando || salvando}>
            Tirar uma foto
          </Botao>
        )}
        {foto && (
          <Botao variante="terciario" icone={Trash2} onClick={() => setFoto(null)} disabled={processando || salvando}>
            Remover foto
          </Botao>
        )}
      </div>

      <Botao larguraTotal carregando={salvando} textoCarregando="Salvando..." onClick={() => void concluir()} disabled={processando}>
        {foto ? textoConcluir : textoSemFoto}
      </Botao>
    </div>
  );
}
