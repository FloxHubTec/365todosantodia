import { useState, type FormEvent } from 'react';
import { Mail, Send } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Campo } from '@/components/ui/Campo';
import { useConexao } from '@/contexts/ConexaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { LinksApoio } from '@/features/acesso/LinksApoio';
import { solicitarRecuperacao } from '@/services/autenticacao';
import { ErroAcesso, mensagemDeErro } from '@/types/erros';
import type { SolicitacaoRecuperacao } from '@/types';
import { validarEmail } from '@/utils/validacao';

const linkClasse = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

/**
 * A07 Recuperar senha. A resposta é igual exista ou não a conta, para não revelar cadastros.
 * Com `?compra=1`, fala com quem comprou no site: a conta já existe e só falta a senha.
 */
export function RecuperarSenha() {
  const { estado } = useConexao();
  const [parametros] = useSearchParams();
  const compra = parametros.get('compra') === '1';
  const local = useLocation();
  // O e-mail vem do cadastro pela navegação, nunca pelo endereço da página.
  const [email, setEmail] = useState((local.state as { email?: string } | null)?.email ?? '');
  const [erro, setErro] = useState<string | undefined>();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<SolicitacaoRecuperacao | null>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const invalido = validarEmail(email);
    setErro(invalido ?? undefined);
    setErroGeral(null);
    if (invalido) return;
    if (estado === 'offline') return setErroGeral(new ErroAcesso('conexao').mensagemUsuario);
    setEnviando(true);
    try {
      setResultado(await solicitarRecuperacao(email));
    } catch (falha) {
      setErroGeral(mensagemDeErro(falha));
    } finally {
      setEnviando(false);
    }
  };

  if (resultado) {
    return (
      <>
        <CabecalhoPagina titulo={compra ? 'Confira o seu e-mail' : 'Pedido registrado'} descricao={`Se houver uma conta com ${email.trim()}, as instruções para criar ${compra ? 'a sua' : 'uma nova'} senha serão enviadas para esse e-mail.`} />
        <div className="flex flex-col gap-5">
          {resultado.simulada ? (
            <>
              <AvisoDemonstracao>
                Nesta versão, nenhum e-mail é enviado. Use o botão abaixo para simular o link que chegaria na sua caixa de entrada.
              </AvisoDemonstracao>
              <BotaoLink to={`/redefinir-senha?codigo=${encodeURIComponent(resultado.codigoDemonstracao)}`} larguraTotal>
                Abrir o link de demonstração
              </BotaoLink>
            </>
          ) : (
            <p className="text-texto-secundario">
              Abra o link que enviamos para o seu e-mail para criar a {compra ? 'sua' : 'nova'} senha. Se não chegar em alguns minutos, confira a caixa de spam ou peça de novo.
            </p>
          )}
          <p className="text-texto-secundario">
            Não lembra qual e-mail usou?{' '}
            <Link to="/recuperar-acesso" className={linkClasse}>
              Veja outras formas de recuperar o acesso
            </Link>
          </p>
          <BotaoLink to="/entrar" variante="secundario" larguraTotal>
            Voltar para Entrar
          </BotaoLink>
        </div>
      </>
    );
  }

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/entrar" />} titulo={compra ? 'Criar minha senha' : 'Recuperar minha senha'} descricao={compra ? 'Sua conta já foi criada na compra. Escreva o mesmo e-mail e enviaremos um link para você criar a senha.' : 'Escreva o e-mail da sua conta. Vamos enviar as instruções para criar uma nova senha.'} />
      <AvisoSemInternet mensagem="Para recuperar sua senha, você precisa estar conectado à internet." />
      {erroGeral && <Alerta tom="erro" titulo={erroGeral} urgente className="mb-6" />}
      <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-col gap-5" aria-label={compra ? 'Criar minha senha' : 'Recuperar minha senha'}>
        <Campo rotulo="E-mail" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} icone={Mail} value={email} onChange={(e) => setEmail(e.target.value)} erro={erro} />
        <Botao type="submit" larguraTotal icone={Send} carregando={enviando} textoCarregando="Enviando pedido...">
          {compra ? 'Receber o link' : 'Pedir nova senha'}
        </Botao>
      </form>
      <p className="mt-6 text-center">
        <Link to="/recuperar-acesso" className={linkClasse}>
          Não lembro meu e-mail
        </Link>
      </p>
      <div className="mt-8">
        <LinksApoio />
      </div>
    </>
  );
}
