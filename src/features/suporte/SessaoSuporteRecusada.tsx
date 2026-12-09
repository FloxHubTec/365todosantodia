/** Quadro aberto com uma sessão encerrada, vencida ou de outra conta: não mostra nada da conta. */
export function SessaoSuporteRecusada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-app flex-col justify-center gap-4 px-6 py-10 text-texto">
      <h1 className="font-titulo text-titulo-tela font-semibold">Sessão de suporte indisponível</h1>
      <p className="text-corpo text-texto-secundario">Esta sessão foi encerrada, venceu ou não foi aberta pela sua conta. Volte ao ADM Master e abra uma nova sessão.</p>
      <a href="/master/suporte" target="_top" className="toque-minimo inline-flex items-center self-start rounded-pequeno font-semibold text-link underline underline-offset-4 foco-visivel">
        Voltar à Central de suporte
      </a>
    </main>
  );
}
