import { useState, type FormEvent } from 'react';
import { CircleCheck, KeyRound } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { EstadoVazio } from '@/components/ui/Estados';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { LinksApoio } from '@/features/acesso/LinksApoio';
import { redefinirSenha } from '@/services/autenticacao';
import { provedorDados } from '@/config/ambiente';
import { ErroAcesso, mensagemDeErro } from '@/types/erros';
import { SENHA_MINIMO, validarSenhaNova } from '@/utils/validacao';

/** A08 Criar nova senha, aberta pelo link de recuperação. */
export function RedefinirSenha() {
  const [parametros] = useSearchParams();
  // Demonstração: `codigo`. Real: `token_hash`, que vale em qualquer aparelho e só é gasto ao salvar.
  const codigo = parametros.get('codigo') ?? parametros.get('token_hash') ?? '';
  const { estado } = useConexao();
  const { sair } = useSessao();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | undefined>();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  // Na demonstração, sem código no endereço o link já é inválido. Com o Auth real,
  // a sessão de recuperação é conferida ao salvar (a senha atual não é pedida).
  const [linkInvalido, setLinkInvalido] = useState(provedorDados === 'mock' && !codigo);
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);

  if (concluido) {
    return (
      <EstadoVazio
        nivelTitulo={1}
        icone={CircleCheck}
        titulo="Senha alterada"
        descricao="Agora é só entrar com a nova senha."
        acao={<BotaoLink to="/entrar" replace>Ir para Entrar</BotaoLink>}
      />
    );
  }

  if (linkInvalido) {
    return (
      <EstadoVazio
        nivelTitulo={1}
        icone={KeyRound}
        titulo="Este link não vale mais"
        descricao="Links de recuperação valem uma única vez. Peça um novo para criar sua senha."
        acao={<BotaoLink to="/recuperar-senha" replace>Pedir um novo link</BotaoLink>}
      />
    );
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const invalido = validarSenhaNova(senha);
    setErro(invalido ?? undefined);
    setErroGeral(null);
    if (invalido) return;
    if (estado === 'offline') return setErroGeral(new ErroAcesso('conexao').mensagemUsuario);
    setEnviando(true);
    try {
      await redefinirSenha(codigo, senha);
      // O link abre uma sessão que termina ao salvar. A tela precisa saber disso: sem limpar,
      // a pessoa parecia dentro do app e toda gravação, áudio e leitura era recusada.
      await sair().catch(() => undefined);
      setConcluido(true);
    } catch (falha) {
      if (falha instanceof ErroAcesso && falha.motivo === 'link_invalido') setLinkInvalido(true);
      else setErroGeral(mensagemDeErro(falha));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina titulo="Criar nova senha" descricao="Escolha uma senha nova para a sua conta." />
      <AvisoSemInternet mensagem="Para trocar sua senha, você precisa estar conectado à internet." />
      {erroGeral && <Alerta tom="erro" titulo={erroGeral} urgente className="mb-6" />}
      <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-col gap-5" aria-label="Criar nova senha">
        <CampoSenha rotulo="Nova senha" autoComplete="new-password" ajuda={`Use pelo menos ${SENHA_MINIMO} caracteres.`} value={senha} onChange={(e) => setSenha(e.target.value)} erro={erro} />
        <Botao type="submit" larguraTotal carregando={enviando} textoCarregando="Salvando...">
          Salvar nova senha
        </Botao>
      </form>
      <div className="mt-8">
        <LinksApoio />
      </div>
    </>
  );
}
