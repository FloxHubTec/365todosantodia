import { useId, useState } from 'react';
import { Check } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { useConsulta } from '@/hooks/useConsulta';
import { obterHumor, salvarHumor } from '@/services/uso';
import type { DataCivil, Humor } from '@/types';
import { cx } from '@/utils/classes';
import { dataCivil } from '@/utils/formatacao';
import { TextoPrivado, useModoSuporte } from '@/features/privacidade/ModoSuporte';
import { OPCOES_HUMOR } from './humor';

/**
 * "Como você está hoje?" (A19). Opcional, sem julgamento e privado (RN-05): não vai para
 * administração, relatórios, marketing nem logs. Preparado para o calendário emocional do
 * Diário (PROMPT 07).
 */
export function SeletorHumor({ assinanteId, data, titulo = 'Como você está hoje?', nivelTitulo = 2, aoSalvar }: { assinanteId: string; data?: DataCivil; titulo?: string; nivelTitulo?: 2 | 3; aoSalvar?: () => void }) {
  const nome = useId();
  const hoje = data ?? dataCivil();
  const Titulo = nivelTitulo === 2 ? 'h2' : 'h3';
  const suporte = useModoSuporte();
  const registro = useConsulta(() => obterHumor(assinanteId, hoje), [assinanteId, hoje]);
  const [escolha, setEscolha] = useState<Humor | null>(null);
  const [editando, setEditando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const salvo = registro.dados?.humor ?? null;
  const selecionado = escolha ?? salvo;
  const mostrandoConfirmacao = salvo !== null && !editando;

  const salvar = async () => {
    if (!selecionado) return;
    setSalvando(true);
    setFalhou(false);
    try {
      await salvarHumor(assinanteId, { data: hoje, humor: selecionado, registradoEm: new Date().toISOString() });
      registro.recarregar();
      aoSalvar?.();
      setEditando(false);
      setEscolha(null);
    } catch {
      setFalhou(true);
    } finally {
      setSalvando(false);
    }
  };

  const textoSalvo = OPCOES_HUMOR.find((o) => o.valor === salvo)?.texto;

  // Sessão de suporte: o registro emocional nunca aparece (RN-05).
  if (suporte)
    return (
      <section aria-labelledby={`${nome}-titulo`} className="flex flex-col gap-2">
        <Titulo id={`${nome}-titulo`} className="font-titulo text-titulo-secao font-semibold">
          {titulo}
        </Titulo>
        <TextoPrivado>{null}</TextoPrivado>
      </section>
    );

  return (
    <section aria-labelledby={`${nome}-titulo`} className="flex flex-col gap-4">
      <Titulo id={`${nome}-titulo`} className="font-titulo text-titulo-secao font-semibold">
        {titulo}
      </Titulo>
      {mostrandoConfirmacao ? (
        <div className="flex flex-col items-start gap-3 rounded-grande border border-borda bg-card p-5" role="status">
          <p className="flex items-center gap-2 font-semibold">
            <Check aria-hidden size={20} className="text-sucesso" /> Registrado. Obrigado por compartilhar.
          </p>
          <p className="text-texto-secundario">
            {data ? 'Você marcou' : 'Hoje você marcou'}: <strong className="text-texto">{textoSalvo}</strong>.
          </p>
          <Botao variante="terciario" tamanho="compacto" onClick={() => setEditando(true)}>
            Mudar minha resposta
          </Botao>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void salvar();
          }}
        >
          <fieldset>
            <legend className="sr-only">{titulo}</legend>
            <div className="grid grid-cols-3 gap-2 celular:grid-cols-5 texto-ampliado:grid-cols-2 texto-ampliado:celular:grid-cols-3">
              {OPCOES_HUMOR.map((o) => (
                <label key={o.valor} className="relative">
                  <input type="radio" name={nome} value={o.valor} checked={selecionado === o.valor} onChange={() => setEscolha(o.valor)} className="peer sr-only" />
                  <span
                    className={cx(
                      'flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-medio border-[1.5px] p-2 text-center transicao-rapida pressionavel',
                      'peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foco',
                      selecionado === o.valor ? 'border-destaque bg-card-selecionado' : 'border-borda bg-card hover:bg-card-selecionado',
                    )}
                  >
                    <span aria-hidden className="text-titulo-secao leading-none">
                      {o.emoji}
                    </span>
                    <span className="text-apoio font-semibold leading-tight">{o.texto}</span>
                    {selecionado === o.valor && <Check aria-hidden size={16} className="text-destaque" />}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {falhou && <p className="text-erro font-semibold">Não conseguimos salvar agora. Tente de novo.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <Botao type="submit" variante="secundario" tamanho="compacto" disabled={!selecionado} carregando={salvando} textoCarregando="Salvando...">
              Salvar
            </Botao>
            {editando && (
              <Botao variante="terciario" tamanho="compacto" onClick={() => (setEditando(false), setEscolha(null))}>
                Manter como estava
              </Botao>
            )}
          </div>
          <p className="text-legenda text-texto-secundario">É opcional. Seu registro fica salvo neste aparelho e não aparece para a equipe do aplicativo.</p>
        </form>
      )}
    </section>
  );
}
