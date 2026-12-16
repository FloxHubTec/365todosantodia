/** Motivos de falha no acesso, traduzidos em mensagens simples para a pessoa. */
export type MotivoErroAcesso = 'credenciais' | 'conexao' | 'servidor' | 'email_em_uso' | 'confirmar_email' | 'segundo_fator' | 'link_invalido' | 'dados_invalidos' | 'armazenamento' | 'sem_permissao' | 'somente_leitura' | 'desconhecido';

export const MENSAGENS_ERRO_ACESSO: Record<MotivoErroAcesso, string> = {
  credenciais: 'Não conseguimos entrar na sua conta. Confira seus dados e tente novamente.',
  conexao: 'Você está sem internet. Conecte-se e tente de novo.',
  servidor: 'O servidor do aplicativo não está configurado ou não respondeu. Tente de novo em instantes.',
  email_em_uso: 'Já existe uma conta com este e-mail. Entre na sua conta ou recupere sua senha.',
  confirmar_email: 'Conta criada. Abra o link que enviamos para o seu e-mail para entrar pela primeira vez.',
  segundo_fator: 'Confirme o código do seu aplicativo autenticador para entrar.',
  link_invalido: 'Este link de recuperação não vale mais. Peça um novo.',
  dados_invalidos: 'Algumas informações precisam de ajuste. Confira os campos indicados.',
  armazenamento: 'Este navegador não permite guardar sua conta neste aparelho. Tente outro navegador.',
  sem_permissao: 'Esta ação não está liberada para o seu perfil. Se precisar dela, fale com a FloxHub.',
  somente_leitura: 'Sessão de suporte somente para leitura: nada é gravado nem alterado em nome desta conta.',
  desconhecido: 'Não foi possível concluir agora. Tente de novo em alguns minutos.',
};

export class ErroAcesso extends Error {
  readonly motivo: MotivoErroAcesso;
  readonly mensagemUsuario: string;

  constructor(motivo: MotivoErroAcesso, opcoes?: ErrorOptions) {
    super(`Falha de acesso: ${motivo}`, opcoes);
    this.name = 'ErroAcesso';
    this.motivo = motivo;
    this.mensagemUsuario = MENSAGENS_ERRO_ACESSO[motivo];
  }
}

/** Regra editorial não atendida (PROMPT 10), com o que falta para a equipe corrigir. */
export class ErroEditorial extends Error {
  readonly mensagemUsuario: string;
  readonly faltas: Array<{ campo: string; texto: string }>;

  constructor(mensagem: string, faltas: Array<{ campo: string; texto: string }> = []) {
    super(mensagem);
    this.name = 'ErroEditorial';
    this.mensagemUsuario = mensagem;
    this.faltas = faltas;
  }
}

/** Mensagem para a pessoa a partir de qualquer erro. */
export function mensagemDeErro(erro: unknown): string {
  return erro instanceof ErroAcesso || erro instanceof ErroEditorial ? erro.mensagemUsuario : MENSAGENS_ERRO_ACESSO.desconhecido;
}
