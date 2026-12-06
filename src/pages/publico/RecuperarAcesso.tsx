import { BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Card } from '@/components/ui/Card';
import { ContatoSuporte } from '@/features/ajuda/ContatoSuporte';

/** A09 Recuperar acesso: para quem não lembra o e-mail da conta. */
export function RecuperarAcesso() {
  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/entrar" />} titulo="Não lembro meu e-mail" descricao="Algumas dicas para encontrar o e-mail da sua conta." />
      <div className="flex flex-col gap-6">
        <Card>
          <ol className="flex list-decimal flex-col gap-3 pl-5">
            <li>Procure na caixa de entrada dos seus e-mails uma mensagem do 365 Todo Santo Dia.</li>
            <li>Tente os e-mails que você costuma usar, um de cada vez, em "Esqueci minha senha".</li>
            <li>Se alguém ajudou você no cadastro, pergunte qual e-mail foi usado.</li>
          </ol>
        </Card>
        <BotaoLink to="/recuperar-senha" larguraTotal>
          Tentar recuperar a senha
        </BotaoLink>
        <ContatoSuporte />
      </div>
    </>
  );
}
