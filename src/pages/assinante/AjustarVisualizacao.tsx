import { RotateCcw } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Card } from '@/components/ui/Card';
import { GrupoOpcoes, Interruptor } from '@/components/ui/Escolhas';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import type { TamanhoTexto } from '@/types';

const TAMANHOS: Array<{ valor: TamanhoTexto; texto: string; descricao: string }> = [
  { valor: 'normal', texto: 'Normal', descricao: 'Tamanho padrão do aplicativo' },
  { valor: 'grande', texto: 'Grande', descricao: 'Textos um pouco maiores' },
  { valor: 'extra', texto: 'Extra grande', descricao: 'Textos bem maiores, em uma coluna' },
];

/** A75: Ajustar visualização (DESIGN_SYSTEM 8.2). Funcional desde a fundação. */
/** `voltarPara`: destino do Voltar quando não há histórico (perfil no app; boas-vindas fora dele). */
export function AjustarVisualizacao({ voltarPara = '/app/perfil' }: { voltarPara?: string }) {
  const { preferencias, atualizar, restaurarPadrao, persistida } = usePreferencias();
  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao={voltarPara} />} titulo="Ajustar visualização" descricao="As mudanças valem na hora para todo o aplicativo." />

      {!persistida && (
        <Alerta tom="atencao" titulo="Sua escolha vale só nesta visita" className="mb-6">
          Este navegador não deixou guardar a preferência neste dispositivo.
        </Alerta>
      )}

      <div className="flex flex-col gap-8">
        <GrupoOpcoes
          legenda="Tamanho do texto"
          nome="tamanho-texto"
          variante="cartao"
          opcoes={TAMANHOS}
          valor={preferencias.tamanhoTexto}
          aoMudar={(valor) => atualizar({ tamanhoTexto: valor as TamanhoTexto })}
        />

        <div className="flex flex-col gap-2 border-t border-divisor pt-6">
          <Interruptor rotulo="Contraste ampliado" descricao="Cores mais fortes para facilitar a leitura." ligado={preferencias.contrasteAmpliado} aoMudar={(v) => atualizar({ contrasteAmpliado: v })} />
          <Interruptor rotulo="Reduzir animações" descricao="Diminui movimentos na tela." ligado={preferencias.reduzirAnimacoes} aoMudar={(v) => atualizar({ reduzirAnimacoes: v })} />
        </div>

        <section aria-labelledby="titulo-previa" className="flex flex-col gap-3">
          <h2 id="titulo-previa" className="font-titulo text-titulo-secao font-semibold">
            Prévia
          </h2>
          <Card>
            <p className="sobretitulo text-sobretitulo text-destaque">Sua pausa diária</p>
            <p className="mt-2 font-titulo text-titulo-destaque font-semibold">A coragem de recomeçar</p>
            <p className="mt-1 text-apoio text-texto-secundario">Um texto de exemplo para você conferir o tamanho e o contraste.</p>
          </Card>
        </section>

        <Botao variante="secundario" icone={RotateCcw} onClick={restaurarPadrao}>
          Voltar ao padrão
        </Botao>
      </div>
    </>
  );
}
