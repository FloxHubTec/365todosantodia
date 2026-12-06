import { useEffect, useState } from 'react';
import { CircleCheck, Download } from 'lucide-react';
import { Abas } from '@/components/ui/Abas';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Card } from '@/components/ui/Card';
import { abrirConvite, aoMudarConvite, conviteDisponivel, instalacaoConfirmada } from '@/features/instalacao/convite';
import { abertoComoAplicativo, detectarPlataforma, type Plataforma } from '@/features/instalacao/plataforma';

const PASSOS: Record<Plataforma, { titulo: string; passos: string[] }> = {
  android: {
    titulo: 'Android',
    passos: ['Abra este site no navegador Chrome.', 'Toque nos três pontinhos, no canto de cima da tela.', 'Toque em "Instalar aplicativo" ou "Adicionar à tela inicial".', 'Confirme. O ícone do 365 aparece junto com os outros aplicativos.'],
  },
  iphone: {
    titulo: 'iPhone e iPad',
    passos: ['Abra este site no Safari.', 'Toque no botão Compartilhar (um quadrado com uma seta para cima), na parte de baixo da tela.', 'Role a lista e toque em "Adicionar à Tela de Início".', 'Toque em "Adicionar". O ícone do 365 aparece na tela do aparelho.'],
  },
  computador: {
    titulo: 'Computador',
    passos: ['Abra este site no Chrome ou no Edge.', 'Procure o ícone de instalar no fim da barra de endereço, ou abra o menu do navegador.', 'Clique em "Instalar". Nem todos os navegadores oferecem esta opção; nesse caso, use o site normalmente.'],
  },
};

/**
 * A11 Instalar no celular. Instalar é opcional: o site funciona normalmente no navegador.
 * O botão automático só aparece se o navegador oferecer (o manifesto chega no PROMPT 15).
 */
export function Instalar() {
  const [plataforma] = useState(() => detectarPlataforma());
  const [disponivel, setDisponivel] = useState(conviteDisponivel);
  const [instalado, setInstalado] = useState(() => abertoComoAplicativo() || instalacaoConfirmada());
  const [resposta, setResposta] = useState<string | null>(null);

  useEffect(
    () =>
      aoMudarConvite(() => {
        setDisponivel(conviteDisponivel());
        setInstalado(abertoComoAplicativo() || instalacaoConfirmada());
      }),
    [],
  );

  const instalar = async () => {
    const r = await abrirConvite();
    if (r === 'recusado') setResposta('Tudo bem. Você pode instalar depois, quando quiser.');
  };

  const ordem: Plataforma[] = [plataforma, ...(['android', 'iphone', 'computador'] as const).filter((p) => p !== plataforma)];

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/boas-vindas" />} titulo="Instalar no celular" descricao="Adicione o 365 Todo Santo Dia à tela do seu celular para acessar com mais facilidade." />
      <div className="flex flex-col gap-6">
        {instalado ? (
          <Alerta tom="sucesso" titulo="O aplicativo já está instalado neste aparelho">
            Você pode abrir o 365 pelo ícone na tela do aparelho.
          </Alerta>
        ) : (
          disponivel && (
            <Card className="flex flex-col gap-3">
              <p>Este navegador permite instalar com um toque.</p>
              <Botao icone={Download} larguraTotal onClick={() => void instalar()}>
                Instalar no meu celular
              </Botao>
            </Card>
          )
        )}
        {resposta && <p role="status">{resposta}</p>}

        <section aria-labelledby="titulo-passos" className="flex flex-col gap-3">
          <h2 id="titulo-passos" className="font-titulo text-titulo-secao font-semibold">
            Passo a passo
          </h2>
          <Abas
            rotulo="Tipo de aparelho"
            abaInicial={plataforma}
            abas={ordem.map((p) => ({
              id: p,
              titulo: PASSOS[p].titulo,
              conteudo: (
                <ol className="flex list-decimal flex-col gap-3 pl-5 text-leitura">
                  {PASSOS[p].passos.map((passo) => (
                    <li key={passo}>{passo}</li>
                  ))}
                </ol>
              ),
            }))}
          />
        </section>

        <p className="flex items-start gap-2 text-texto-secundario">
          <CircleCheck aria-hidden size={20} className="mt-0.5 shrink-0 text-sucesso" />
          Instalar não é obrigatório. Você pode continuar usando o 365 pelo navegador.
        </p>
        <BotaoVoltar destinoPadrao="/boas-vindas" texto="Fazer isso depois" />
      </div>
    </>
  );
}
