/** Motivos de falha no acesso, traduzidos em mensagens simples para a pessoa. */
export type MotivoErroAcesso = 'credenciais' | 'conexao' | 'email_em_uso' | 'link_invalido' | 'dados_invalidos' | 'armazenamento' | 'desconhecido';

const MENSAGENS: Record<MotivoErroAcesso, string> = {
  credenciais: 'Não conseguimos entrar na sua conta. Confira seus dados e tente novamente.',
  conexao: 'Você está sem internet. Conecte-se e tente de novo.',
  email_em_uso: 'Já existe uma conta com este e-mail. Entre na sua conta ou recupere sua senha.',
  link_invalido: 'Este link de recuperação não vale mais. Peça um novo.',
  dados_invalidos: 'Algumas informações precisam de ajuste. Confira os campos indicados.',
  armazenamento: 'Este navegador não permite guardar sua conta neste aparelho. Tente outro navegador.',
  desconhecido: 'Não foi possível concluir agora. Tente de novo em alguns minutos.',
};

export class ErroAcesso extends Error {
  readonly motivo: MotivoErroAcesso;
  readonly mensagemUsuario: string;

  constructor(motivo: MotivoErroAcesso, opcoes?: ErrorOptions) {
    super(`Falha de acesso: ${motivo}`, opcoes);
    this.name = 'ErroAcesso';
    this.motivo = motivo;
    this.mensagemUsuario = MENSAGENS[motivo];
  }
}

/** Mensagem para a pessoa a partir de qualquer erro. */
export function mensagemDeErro(erro: unknown): string {
  return erro instanceof ErroAcesso ? erro.mensagemUsuario : MENSAGENS.desconhecido;
}
