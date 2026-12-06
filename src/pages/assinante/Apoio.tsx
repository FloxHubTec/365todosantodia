import { HeartHandshake } from 'lucide-react';
import { Link } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';

/**
 * Orientação para buscar ajuda profissional ou de emergência (RF-064). Sem contatos até a
 * lista ser validada pela responsável (PD-095): nenhum número é inventado.
 */
export function Apoio() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Quando procurar ajuda" icone={HeartHandshake} antes={<BotaoVoltar destinoPadrao="/app/hoje" />} />
      <Alerta tom="atencao" titulo="Se você corre perigo agora">
        Procure imediatamente o serviço de emergência da sua cidade ou vá ao pronto-socorro mais próximo. Se puder, peça a alguém de confiança para ficar com você.
      </Alerta>
      <section aria-labelledby="titulo-quando" className="flex flex-col gap-3">
        <CabecalhoSecao id="titulo-quando" titulo="Sinais de que vale buscar um profissional" />
        <ul className="flex list-disc flex-col gap-2 pl-6 text-leitura">
          <li>A tristeza, o medo ou a ansiedade duram semanas e atrapalham o dia a dia.</li>
          <li>O sono, o apetite ou o trabalho mudaram muito.</li>
          <li>Você sente que não dá conta sozinho.</li>
          <li>Surgem pensamentos de se machucar.</li>
        </ul>
      </section>
      <section aria-labelledby="titulo-onde" className="flex flex-col gap-3">
        <CabecalhoSecao id="titulo-onde" titulo="Onde procurar" />
        <p className="text-leitura">Um médico, um psicólogo ou a unidade de saúde mais perto de você. Conversar com alguém de confiança também ajuda a dar o primeiro passo.</p>
      </section>
      <p className="text-apoio text-texto-secundario">
        O 365 Todo Santo Dia oferece conteúdos de acolhimento e reflexão. Não faz atendimento psicológico nem acompanha situações de emergência. Para dúvidas sobre o funcionamento do aplicativo, use{' '}
        <Link to="/app/ajuda" className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">Ajuda com o aplicativo</Link>.
      </p>
    </div>
  );
}
