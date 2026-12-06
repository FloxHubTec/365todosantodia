import { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { useSessao } from '@/contexts/SessaoContext';
import { useFocoNoTitulo } from '@/features/acesso/useFocoNoTitulo';
import { ETAPAS_TUTORIAL } from '@/features/tutorial/etapas';
import { lerEstadoTutorial, salvarEstadoTutorial } from '@/features/tutorial/estado';
import { NARRACOES } from '@/features/tutorial/narracoes';
import { OuvirExplicacao } from '@/features/tutorial/OuvirExplicacao';
import { INICIO_POR_PERFIL } from '@/routes/destinos';

const TOTAL = ETAPAS_TUTORIAL.length;
const limitar = (n: number) => Math.min(Math.max(n, 0), TOTAL - 1);

/**
 * A10 Tutorial do primeiro acesso. Uma ideia por etapa, botões grandes, sem gestos.
 * Pode sair a qualquer momento e retomar de onde parou neste aparelho.
 */
export function Tutorial() {
  const { sessao } = useSessao();
  const navegar = useNavigate();
  const [inicial] = useState(lerEstadoTutorial);
  const retomando = inicial.situacao === 'em_andamento' && inicial.etapa > 0;
  const [indice, setIndice] = useState(retomando ? limitar(inicial.etapa) : 0);
  const [avisoRetomada, setAvisoRetomada] = useState(retomando);
  const titulo = useFocoNoTitulo<HTMLHeadingElement>(indice);
  const etapa = ETAPAS_TUTORIAL[indice] ?? ETAPAS_TUTORIAL[0];
  if (!etapa) return null;
  const ultima = indice === TOTAL - 1;
  const destino = sessao ? INICIO_POR_PERFIL[sessao.perfil] : '/boas-vindas';

  const irPara = (novo: number) => {
    const alvo = limitar(novo);
    setIndice(alvo);
    setAvisoRetomada(false);
    salvarEstadoTutorial({ situacao: 'em_andamento', etapa: alvo });
  };

  const encerrar = (situacao: 'concluido' | 'pulado') => {
    salvarEstadoTutorial({ situacao, etapa: 0 });
    void navegar(destino, { replace: true });
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="sobretitulo min-w-0 flex-1 basis-32 text-sobretitulo text-texto-secundario">Apresentação do aplicativo</p>
        {!ultima && (
          <Botao variante="terciario" tamanho="compacto" onClick={() => encerrar('pulado')}>
            Pular apresentação
          </Botao>
        )}
      </div>

      <IndicadorProgresso variante="etapas" rotulo="Apresentação" atual={indice + 1} total={TOTAL} textoValor={`Etapa ${indice + 1} de ${TOTAL}`} />

      {avisoRetomada && (
        <Alerta tom="informacao" titulo="Continuando de onde você parou" acao={<Botao variante="terciario" tamanho="compacto" onClick={() => irPara(0)}>Começar do início</Botao>} />
      )}

      <section key={etapa.id} aria-labelledby="titulo-etapa" className="entrada-suave flex flex-col gap-5">
        <div role="img" aria-label={etapa.descricaoIlustracao}>
          <div aria-hidden>{etapa.ilustracao}</div>
        </div>
        <h1 id="titulo-etapa" ref={titulo} tabIndex={-1} className="font-titulo text-titulo-tela font-semibold focus:outline-none">
          {etapa.titulo}
        </h1>
        {etapa.texto.map((p) => (
          <p key={p} className="text-leitura">
            {p}
          </p>
        ))}
        <OuvirExplicacao narracao={NARRACOES[etapa.id]} />
      </section>

      <div className="mt-auto flex flex-col-reverse gap-3 pt-4 celular:flex-row">
        {indice > 0 && (
          <Botao variante="secundario" icone={ArrowLeft} onClick={() => irPara(indice - 1)} className="celular:flex-1">
            Voltar
          </Botao>
        )}
        {ultima ? (
          <Botao icone={Sparkles} onClick={() => encerrar('concluido')} className="celular:flex-1">
            Começar minha jornada
          </Botao>
        ) : (
          <Botao iconeDireita={ArrowRight} onClick={() => irPara(indice + 1)} className="celular:flex-1">
            Continuar
          </Botao>
        )}
      </div>
    </div>
  );
}
