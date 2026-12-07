import { lazy, Suspense, useRef, useState, type FormEvent } from 'react';
import { LogIn, Mail } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Campo } from '@/components/ui/Campo';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { LinksApoio } from '@/features/acesso/LinksApoio';
import { INICIO_APLICATIVO } from '@/routes/destinos';
import { ErroAcesso, mensagemDeErro } from '@/types/erros';
import { validarEmail } from '@/utils/validacao';

/** Acesso rápido de demonstração: só existe no pacote de desenvolvimento (DT-028). */
const AcessoDemonstracao = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import('@/features/dev/AcessoDemonstracao')).AcessoDemonstracao }))
  : null;

const linkClasse = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

/** A03 Entrar. E-mail e senha na Fase 1 (PD-011 define outras modalidades na Fase 2). */
export function Entrar() {
  const { sessao, carregando, sessaoEncerrada, entrar } = useSessao();
  const { estado } = useConexao();
  const local = useLocation();
  const navegar = useNavigate();
  const de = (local.state as { de?: string } | null)?.de;
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [manter, setManter] = useState(true);
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const campoEmail = useRef<HTMLInputElement>(null);
  const campoSenha = useRef<HTMLInputElement>(null);
  const alerta = useRef<HTMLDivElement>(null);

  if (carregando) return <Carregando />;
  if (sessao && !enviando) return <Navigate to={de ?? INICIO_APLICATIVO} replace />;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const novos = { email: validarEmail(email) ?? undefined, senha: senha ? undefined : 'Escreva sua senha para continuar.' };
    setErros(novos);
    setErroGeral(null);
    if (novos.email) return campoEmail.current?.focus();
    if (novos.senha) return campoSenha.current?.focus();
    if (estado === 'offline') {
      setErroGeral(new ErroAcesso('conexao').mensagemUsuario);
      return requestAnimationFrame(() => alerta.current?.focus());
    }
    setEnviando(true);
    try {
      await entrar({ modalidade: 'email_senha', email, senha, manterConectado: manter });
      void navegar(de ?? INICIO_APLICATIVO, { replace: true });
    } catch (erro) {
      setEnviando(false);
      setErroGeral(mensagemDeErro(erro));
      requestAnimationFrame(() => alerta.current?.focus());
    }
  };

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/boas-vindas" />} titulo="Entrar na minha conta" descricao="Use o e-mail e a senha do seu cadastro." />

      {sessaoEncerrada && !erroGeral && (
        <Alerta tom="informacao" titulo="Sua sessão terminou" className="mb-6">
          Entre de novo para continuar.
        </Alerta>
      )}
      <AvisoSemInternet mensagem="Para entrar, conecte-se à internet." />
      {erroGeral && (
        <div ref={alerta} tabIndex={-1} className="mb-6 focus:outline-none">
          <Alerta tom="erro" titulo={erroGeral} urgente />
        </div>
      )}

      <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-col gap-5" aria-label="Entrar na minha conta">
        <Campo
          ref={campoEmail}
          rotulo="E-mail"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          icone={Mail}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={erros.email}
        />
        <CampoSenha ref={campoSenha} rotulo="Senha" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
        <CaixaSelecao rotulo="Manter minha conta conectada" descricao="Desmarque se outras pessoas usam este aparelho." checked={manter} onChange={(e) => setManter(e.target.checked)} />
        <Botao type="submit" larguraTotal icone={LogIn} carregando={enviando} textoCarregando="Entrando...">
          Entrar
        </Botao>
      </form>

      <div className="mt-6 flex flex-col items-center gap-4 text-center">
        <Link to="/recuperar-senha" className={linkClasse}>
          Esqueci minha senha
        </Link>
        <p>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className={linkClasse}>
            Criar minha conta
          </Link>
        </p>
      </div>

      {AcessoDemonstracao && (
        <Suspense fallback={null}>
          <AcessoDemonstracao destino={de} />
        </Suspense>
      )}

      <div className="mt-8">
        <LinksApoio />
      </div>
    </>
  );
}
