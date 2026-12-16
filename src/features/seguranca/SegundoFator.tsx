/**
 * Segundo fator (TOTP) na tela de Segurança e privacidade.
 *
 * Só aparece quando o adaptador real oferece o recurso. O segredo é mostrado em
 * texto além do QR code, para funcionar com leitor de tela e sem câmera.
 */
import { useState } from 'react';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useConsulta } from '@/hooks/useConsulta';
import {
  confirmarInscricaoSegundoFator,
  iniciarInscricaoSegundoFator,
  listarFatores,
  removerFator,
} from '@/services/autenticacao';
import type { InscricaoSegundoFator } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarData } from '@/utils/formatacao';

/** O SDK do Supabase já devolve o QR code como data URL. Só codificamos SVG puro. */
export function urlDoQrCode(qrCode: string): string {
  if (qrCode.startsWith('data:')) return qrCode;
  return `data:image/svg+xml;utf-8,${encodeURIComponent(qrCode)}`;
}

export function SegundoFator() {
  const fatores = useConsulta(listarFatores, []);
  const [inscricao, setInscricao] = useState<InscricaoSegundoFator | null>(null);
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);
  const [paraRemover, setParaRemover] = useState<{ id: string; nome: string } | null>(null);

  const ativo = (fatores.dados ?? []).find((fator) => fator.verificado) ?? null;

  const iniciar = async () => {
    setProcessando(true);
    setErro(null);
    setAviso(null);
    try {
      setInscricao(await iniciarInscricaoSegundoFator('365 Todo Santo Dia'));
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    } finally {
      setProcessando(false);
    }
  };

  const confirmar = async () => {
    if (!inscricao) return;
    const limpo = codigo.replace(/\D/g, '');
    if (limpo.length !== 6) return setErro('Digite os 6 dígitos do aplicativo autenticador.');
    setProcessando(true);
    setErro(null);
    try {
      await confirmarInscricaoSegundoFator(inscricao.fatorId, limpo);
      setInscricao(null);
      setCodigo('');
      setAviso('Segundo fator ativado.');
      fatores.recarregar();
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    } finally {
      setProcessando(false);
    }
  };

  const desativar = async () => {
    if (!paraRemover) return;
    setProcessando(true);
    setErro(null);
    try {
      await removerFator(paraRemover.id);
      setParaRemover(null);
      setAviso('Segundo fator desativado.');
      fatores.recarregar();
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    } finally {
      setProcessando(false);
    }
  };

  return (
    <section aria-labelledby="sec-segundo-fator" className="flex flex-col gap-3">
      <CabecalhoSecao
        id="sec-segundo-fator"
        titulo="Segundo fator"
        descricao="Uma segunda confirmação além da senha, com um aplicativo autenticador."
      />

      {fatores.situacao === 'carregando' ? (
        <Carregando />
      ) : (
        <>
          {aviso && <Alerta tom="sucesso" titulo={aviso} />}
          {erro && <Alerta tom="erro" titulo={erro} />}

          {ativo ? (
            <>
              <p className="text-texto-secundario">
                Ativado em {formatarData(ativo.criadoEm)}. Ao entrar, além da senha, o aplicativo pede o código.
              </p>
              <Botao variante="secundario" icone={ShieldOff} larguraTotal onClick={() => setParaRemover(ativo)}>
                Desativar segundo fator
              </Botao>
            </>
          ) : inscricao ? (
            <div className="flex flex-col gap-4">
              <p className="text-texto-secundario">
                1. Abra seu aplicativo autenticador e leia o QR code abaixo, ou digite o código em texto.
              </p>
              <img
                src={urlDoQrCode(inscricao.qrCode)}
                alt="QR code para configurar o aplicativo autenticador"
                width={200}
                height={200}
                className="rounded-medio border border-divisor bg-superficie p-2"
              />
              <p className="text-apoio text-texto-secundario">Código em texto, para digitar no aplicativo:</p>
              <code className="break-all rounded-pequeno bg-fundo-secundario p-3 text-apoio">{inscricao.segredo}</code>
              <p className="text-texto-secundario">2. Digite o código de 6 dígitos que o aplicativo mostrar.</p>
              <Campo
                rotulo="Código de 6 dígitos"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              <Botao larguraTotal carregando={processando} textoCarregando="Conferindo..." onClick={() => void confirmar()}>
                Confirmar e ativar
              </Botao>
              <Botao
                variante="terciario"
                larguraTotal
                onClick={() => {
                  setInscricao(null);
                  setCodigo('');
                }}
              >
                Cancelar
              </Botao>
            </div>
          ) : (
            <Botao icone={ShieldCheck} larguraTotal carregando={processando} textoCarregando="Preparando..." onClick={() => void iniciar()}>
              Ativar segundo fator
            </Botao>
          )}
        </>
      )}

      <DialogoConfirmacao
        aberto={paraRemover !== null}
        aoFechar={() => setParaRemover(null)}
        aoConfirmar={() => void desativar()}
        titulo="Desativar o segundo fator?"
        mensagem="Sua conta volta a entrar só com a senha. Você pode ativar de novo depois."
        textoConfirmar="Desativar"
        textoCancelar="Manter ativado"
        critico
        carregando={processando}
      />
    </section>
  );
}
