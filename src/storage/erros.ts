/** Falha de armazenamento local. `mensagemUsuario` é segura para exibir; `causa` fica para depuração. */
export class ErroArmazenamento extends Error {
  readonly mensagemUsuario: string;
  constructor(mensagemTecnica: string, mensagemUsuario = 'Não conseguimos salvar neste dispositivo. Verifique o espaço disponível e tente de novo.', options?: { cause?: unknown }) {
    super(mensagemTecnica, options);
    this.name = 'ErroArmazenamento';
    this.mensagemUsuario = mensagemUsuario;
  }
}
