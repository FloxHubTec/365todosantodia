import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Mail, Phone, User, UserPlus } from 'lucide-react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { Campo } from '@/components/ui/Campo';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { LinksApoio } from '@/features/acesso/LinksApoio';
import { useFocoNoTitulo } from '@/features/acesso/useFocoNoTitulo';
import { ConteudoDocumento } from '@/features/legal/ConteudoDocumento';
import type { TipoDocumento } from '@/features/legal/documentos';
import { INICIO_APLICATIVO } from '@/routes/destinos';
import { iniciarPeriodoGratis } from '@/services/acessoAssinatura';
import { ErroAcesso, mensagemDeErro } from '@/types/erros';
import { mascararCelular, SENHA_MINIMO, validarCelular, validarEmail, validarNome, validarSenhaNova } from '@/utils/validacao';

const ETAPAS = ['Seus dados', 'Sua senha', 'Termos e privacidade'] as const;
type Erros = Partial<Record<'nome' | 'email' | 'telefone' | 'senha' | 'termos' | 'privacidade', string>>;

const linkClasse = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

/**
 * A04 Criar conta, em três etapas curtas. Os dados ficam na tela ao voltar e avançar.
 * Pede só o necessário: nada de CPF ou endereço nesta etapa.
 */
export function Cadastro() {
  const { sessao, carregando, cadastrar, recarregar } = useSessao();
  const [parametros] = useSearchParams();
  const gratis = parametros.get('gratis') === '1';
  const { estado } = useConexao();
  const navegar = useNavigate();
  const [etapa, setEtapa] = useState(0);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [termos, setTermos] = useState(false);
  const [privacidade, setPrivacidade] = useState(false);
  const [comunicacoes, setComunicacoes] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [documento, setDocumento] = useState<TipoDocumento | null>(null);
  const titulo = useFocoNoTitulo<HTMLHeadingElement>(etapa);
  const formulario = useRef<HTMLFormElement>(null);

  if (carregando) return <Carregando />;
  if (sessao && !enviando) return <Navigate to={INICIO_APLICATIVO} replace />;

  const focarPrimeiroErro = () =>
    requestAnimationFrame(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const validarEtapa = (): Erros => {
    if (etapa === 0) return { nome: validarNome(nome) ?? undefined, email: validarEmail(email) ?? undefined, telefone: validarCelular(telefone) ?? undefined };
    if (etapa === 1) return { senha: validarSenhaNova(senha) ?? undefined };
    return {
      termos: termos ? undefined : 'Para criar a conta, aceite os termos de uso.',
      privacidade: privacidade ? undefined : 'Para criar a conta, confirme que leu a política de privacidade.',
    };
  };

  const avancar = async (e: FormEvent) => {
    e.preventDefault();
    const novos = validarEtapa();
    setErros(novos);
    setErroGeral(null);
    if (Object.values(novos).some(Boolean)) return focarPrimeiroErro();
    if (etapa < ETAPAS.length - 1) return setEtapa(etapa + 1);
    if (estado === 'offline') return setErroGeral(new ErroAcesso('conexao').mensagemUsuario);

    setEnviando(true);
    try {
      const nova = await cadastrar({ nome, email, telefone, senha, aceitouTermos: termos, cienciaPrivacidade: privacidade, aceitaComunicacoes: comunicacoes, periodoGratis: gratis });
      if (gratis && nova.assinante) {
        try {
          await iniciarPeriodoGratis(nova.assinante.id);
          await recarregar();
          return void navegar('/gratis/grupo', { replace: true, state: { de: '/cadastro/foto' } });
        } catch (motivo) {
          // A conta já existe: a página do período grátis mostra o motivo na hora e permite tentar de novo.
          return void navegar('/gratis', { replace: true, state: { erro: mensagemDeErro(motivo) } });
        }
      }
      void navegar('/cadastro/foto', { replace: true });
    } catch (erro) {
      setEnviando(false);
      if (erro instanceof ErroAcesso && erro.motivo === 'email_em_uso') {
        setEtapa(0);
        setErros({ email: erro.mensagemUsuario });
        return focarPrimeiroErro();
      }
      setErroGeral(mensagemDeErro(erro));
    }
  };

  return (
    <>
      <div className="mb-4">
        {etapa === 0 ? (
          <BotaoVoltar destinoPadrao="/boas-vindas" />
        ) : (
          <Botao variante="terciario" tamanho="compacto" icone={ArrowLeft} onClick={() => setEtapa(etapa - 1)} className="no-underline">
            Voltar
          </Botao>
        )}
      </div>
      <header className="mb-6 flex flex-col gap-4">
        <p className="sobretitulo text-sobretitulo text-texto-secundario">{gratis ? '3 dias grátis' : 'Criar minha conta'}</p>
        <h1 ref={titulo} tabIndex={-1} className="font-titulo text-titulo-tela font-semibold focus:outline-none">
          {ETAPAS[etapa]}
        </h1>
        <IndicadorProgresso variante="etapas" rotulo="Cadastro" atual={etapa + 1} total={ETAPAS.length} textoValor={`Etapa ${etapa + 1} de ${ETAPAS.length}`} />
      </header>

      <AvisoSemInternet mensagem="Para criar sua conta, conecte-se à internet. O que você já preencheu continua aqui." />
      {erroGeral && <Alerta tom="erro" titulo={erroGeral} urgente className="mb-6" />}

      <form ref={formulario} noValidate onSubmit={(e) => void avancar(e)} className="flex flex-col gap-5" aria-label={`Criar minha conta: ${ETAPAS[etapa]}`}>
        {etapa === 0 && (
          <>
            <Campo rotulo="Nome completo" obrigatorio autoComplete="name" autoCapitalize="words" icone={User} value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} />
            <Campo
              rotulo="E-mail"
              obrigatorio
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              icone={Mail}
              ajuda="Você vai usar o e-mail para entrar na conta."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              erro={erros.email}
            />
            {erros.email === new ErroAcesso('email_em_uso').mensagemUsuario && (
              <Alerta tom="informacao" titulo="Comprou o 365? Sua conta já está pronta">
                <p>Ela foi criada na compra, com este e-mail. Você não precisa se cadastrar, só criar a senha.</p>
                <div className="mt-3 flex flex-col items-start gap-3">
                  <BotaoLink to="/recuperar-senha?compra=1" state={{ email: email.trim() }}>
                    Criar minha senha
                  </BotaoLink>
                  <Link to="/entrar" className={linkClasse}>
                    Já tenho senha, quero entrar
                  </Link>
                </div>
              </Alerta>
            )}
            <Campo
              rotulo="Celular com DDD"
              obrigatorio
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              icone={Phone}
              placeholder="(81) 99999-9999"
              value={telefone}
              onChange={(e) => setTelefone(mascararCelular(e.target.value))}
              erro={erros.telefone}
            />
          </>
        )}

        {etapa === 1 && (
          <>
            <CampoSenha
              rotulo="Crie uma senha"
              obrigatorio
              autoComplete="new-password"
              ajuda={`Use pelo menos ${SENHA_MINIMO} caracteres. Toque em Mostrar para conferir o que escreveu.`}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              erro={erros.senha}
            />
          </>
        )}

        {etapa === 2 && (
          <>
            <p className="text-texto-secundario">Leia os documentos e confirme para criar a conta.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Botao variante="terciario" tamanho="compacto" onClick={() => setDocumento('termos')}>
                Ler os termos de uso
              </Botao>
              <Botao variante="terciario" tamanho="compacto" onClick={() => setDocumento('privacidade')}>
                Ler a política de privacidade
              </Botao>
            </div>
            <CaixaSelecao rotulo="Li e aceito os termos de uso" obrigatorio checked={termos} onChange={(e) => setTermos(e.target.checked)} erro={erros.termos} />
            <CaixaSelecao rotulo="Li a política de privacidade e sei como meus dados são tratados" obrigatorio checked={privacidade} onChange={(e) => setPrivacidade(e.target.checked)} erro={erros.privacidade} />
            <CaixaSelecao
              rotulo="Quero receber novidades por e-mail ou WhatsApp (opcional)"
              descricao="Você pode mudar isso depois. Não é necessário para usar o aplicativo."
              checked={comunicacoes}
              onChange={(e) => setComunicacoes(e.target.checked)}
            />
          </>
        )}

        {etapa < ETAPAS.length - 1 ? (
          <Botao type="submit" larguraTotal iconeDireita={ArrowRight}>
            Continuar
          </Botao>
        ) : (
          <Botao type="submit" larguraTotal icone={UserPlus} carregando={enviando} textoCarregando="Criando sua conta...">
            Criar minha conta
          </Botao>
        )}
      </form>

      <p className="mt-6 text-center">
        Já tem conta?{' '}
        <Link to="/entrar" className={linkClasse}>
          Entrar
        </Link>
      </p>
      <div className="mt-8">
        <LinksApoio />
      </div>

      <Dialogo
        aberto={documento !== null}
        aoFechar={() => setDocumento(null)}
        titulo={documento === 'privacidade' ? 'Política de privacidade' : 'Termos de uso'}
        acoes={<Botao onClick={() => setDocumento(null)}>Voltar ao cadastro</Botao>}
      >
        {documento && <ConteudoDocumento tipo={documento} nivelSecao={3} />}
      </Dialogo>
    </>
  );
}
