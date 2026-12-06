import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { useFocoNoTitulo } from '@/features/acesso/useFocoNoTitulo';
import { lerPreferencia, removerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import type { Conteudo } from '@/types';

const ehNumero = (v: unknown): v is number => Number.isInteger(v);

/**
 * Prática guiada em etapas (exame de consciência, exercícios). Pode parar e continuar
 * depois neste aparelho. Não pede respostas escritas e não pontua (A23).
 */
export function RoteiroGuiado({ conteudo, aoConcluir, textoConcluir = 'Concluir prática' }: { conteudo: Conteudo; aoConcluir: () => Promise<void> | void; textoConcluir?: string }) {
  const etapas = [{ titulo: 'Antes de começar', texto: conteudo.texto ?? [conteudo.descricao] }, ...(conteudo.roteiro ?? [])];
  const chave = `roteiro-${conteudo.id}`;
  const [indice, setIndice] = useState(() => Math.min(lerPreferencia(chave, ehNumero) ?? 0, etapas.length - 1));
  const [concluido, setConcluido] = useState(false);
  const titulo = useFocoNoTitulo<HTMLHeadingElement>(`${indice}-${concluido}`);
  const etapa = etapas[indice] ?? etapas[0];
  const ultima = indice === etapas.length - 1;

  const irPara = (n: number) => {
    setIndice(n);
    salvarPreferencia(chave, n);
  };
  const concluir = async () => {
    removerPreferencia(chave);
    await aoConcluir();
    setConcluido(true);
  };

  if (concluido) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-grande border border-borda bg-card p-5" role="status">
        <h2 ref={titulo} tabIndex={-1} className="font-titulo text-titulo-secao font-semibold focus:outline-none">
          Prática concluída
        </h2>
        <p className="text-texto-secundario">Obrigado por reservar este tempo. Você pode voltar a ela quando quiser.</p>
        <Botao variante="secundario" tamanho="compacto" onClick={() => {
            setConcluido(false);
            irPara(0);
          }}>
          Fazer de novo
        </Botao>
      </div>
    );
  }
  if (!etapa) return null;
  return (
    <section aria-labelledby="titulo-etapa-roteiro" className="flex flex-col gap-5">
      <IndicadorProgresso variante="etapas" rotulo="Prática" atual={indice + 1} total={etapas.length} textoValor={`Etapa ${indice + 1} de ${etapas.length}`} />
      <div className="entrada-suave flex flex-col gap-3" key={indice}>
        <h2 id="titulo-etapa-roteiro" ref={titulo} tabIndex={-1} className="font-titulo text-titulo-secao font-semibold focus:outline-none">
          {etapa.titulo}
        </h2>
        {etapa.texto.map((p) => (
          <p key={p} className="text-leitura">
            {p}
          </p>
        ))}
      </div>
      <div className="flex flex-col-reverse gap-3 celular:flex-row">
        {indice > 0 && (
          <Botao variante="secundario" icone={ArrowLeft} onClick={() => irPara(indice - 1)} className="celular:flex-1">
            Voltar
          </Botao>
        )}
        {ultima ? (
          <Botao icone={Check} onClick={() => void concluir()} className="celular:flex-1">
            {textoConcluir}
          </Botao>
        ) : (
          <Botao iconeDireita={ArrowRight} onClick={() => irPara(indice + 1)} className="celular:flex-1">
            Continuar
          </Botao>
        )}
      </div>
      <p className="text-apoio text-texto-secundario">Você pode parar quando quiser. Ao voltar, a prática continua desta etapa.</p>
    </section>
  );
}
