import { useState, type FormEvent } from 'react';
import { Camera, Download, FileText, KeyRound, LogOut, NotebookPen, Save, ShieldCheck, Trash2, Undo2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Avatar } from '@/components/ui/Avatar';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo } from '@/components/ui/Campo';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { SegundoFator } from '@/features/seguranca/SegundoFator';
import { segundoFatorDisponivel } from '@/services/autenticacao';
import { CREDITOS_FOTOS } from '@/features/conteudos/creditosFotos';
import { ListaAtalhos, ListaDados } from '@/features/perfil/Blocos';
import { CANAIS, CATEGORIAS_NOTIFICACAO, normalizarNotificacoes, usePreferenciasNotificacao, type Canal } from '@/features/perfil/preferencias';
import { useConsulta } from '@/hooks/useConsulta';
import { alterarSenha, atualizarDadosPessoais, desistirExclusao, montarExportacaoConta, obterSolicitacaoExclusao, registrarAlteracaoPreferencia, solicitarExclusao, trocaDeEmailPedeSenha } from '@/services/conta';
import { ErroAcesso, mensagemDeErro } from '@/types/erros';
import { salvarNoAparelho } from '@/utils/arquivo';
import { mascararDocumento, somenteDigitos, validarCpfCnpj } from '@/utils/documento';
import { dataCivil, formatarData, formatarDataHora, formatarTelefone } from '@/utils/formatacao';
import { mascararCelular, normalizarEmail, validarCelular, validarEmail, validarNome, validarSenhaNova } from '@/utils/validacao';

type Erros = Partial<Record<'nome' | 'email' | 'telefone' | 'cpfCnpj' | 'senhaAtual', string>>;

/**
 * A61 Editar meus dados (PROMPT 08, seção 7). Usa a mesma base de usuários da sessão. Troca
 * de e-mail ou celular passa por uma confirmação demonstrativa; nada é dado como verificado.
 */
export function MeusDados() {
  const { sessao, recarregar } = useSessao();
  const { estado } = useConexao();
  const navegar = useNavigate();
  const usuario = sessao?.usuario;
  const [nome, setNome] = useState(usuario?.nome ?? '');
  const [email, setEmail] = useState(usuario?.email ?? '');
  const [telefone, setTelefone] = useState(usuario?.telefone ? mascararCelular(usuario.telefone) : '');
  const [cpfCnpj, setCpfCnpj] = useState(sessao?.assinante?.cpfCnpj ? mascararDocumento(sessao.assinante.cpfCnpj) : '');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [salvando, setSalvando] = useState(false);
  const [confirmarContato, setConfirmarContato] = useState(false);
  const [resultado, setResultado] = useState<{ tom: 'sucesso' | 'erro'; texto: string } | null>(null);
  if (!sessao || !usuario) return null;

  const offline = estado === 'offline';
  const mudouEmail = normalizarEmail(email) !== usuario.email;
  const contaReal = trocaDeEmailPedeSenha();
  const pedeSenha = mudouEmail && contaReal;
  const mudouTelefone = telefone.replace(/\D/g, '') !== usuario.telefone;

  const salvar = async () => {
    setConfirmarContato(false);
    setSalvando(true);
    setResultado(null);
    try {
      await atualizarDadosPessoais(usuario.id, { nome, email, telefone, ...(sessao?.assinante ? { cpfCnpj: somenteDigitos(cpfCnpj) } : {}), ...(pedeSenha ? { senhaAtual } : {}) });
      setSenhaAtual('');
      await recarregar();
      setResultado({ tom: 'sucesso', texto: pedeSenha ? `Seus dados foram atualizados. Na próxima vez, entre com ${normalizarEmail(email)}.` : 'Seus dados foram atualizados.' });
    } catch (erro) {
      if (erro instanceof ErroAcesso && erro.motivo === 'email_em_uso') setErros({ email: 'Este e-mail já é usado em outra conta. Use outro e-mail.' });
      setResultado({ tom: 'erro', texto: mensagemDeErro(erro) });
    } finally {
      setSalvando(false);
    }
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const novos: Erros = {
      nome: validarNome(nome) ?? undefined,
      email: validarEmail(email) ?? undefined,
      telefone: validarCelular(telefone) ?? undefined,
      cpfCnpj: sessao?.assinante ? (validarCpfCnpj(cpfCnpj) ?? undefined) : undefined,
      senhaAtual: pedeSenha && !senhaAtual ? 'Escreva sua senha atual para trocar o e-mail.' : undefined,
    };
    setErros(novos);
    if (novos.nome || novos.email || novos.telefone || novos.cpfCnpj || novos.senhaAtual || offline) return;
    if (mudouEmail || mudouTelefone) setConfirmarContato(true);
    else void salvar();
  };

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil" />} titulo="Editar meus dados" />
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar nome={usuario.nome} fotoUrl={sessao.assinante?.fotoUrl ?? usuario.fotoUrl} tamanho={96} />
          <BotaoLink to="/app/perfil/foto" variante="secundario" icone={Camera}>
            Adicionar, trocar ou remover foto
          </BotaoLink>
        </div>
        {sessao.assinante && (
          <ListaDados itens={[{ rotulo: 'Número de assinante', valor: sessao.assinante.numeroPublico }]} />
        )}
        {sessao.assinante && <p className="-mt-3 text-apoio text-texto-secundario">O número de assinante é seu para sempre e não pode ser alterado.</p>}

        <AvisoSemInternet mensagem="Para salvar mudanças nos seus dados, é preciso estar conectado." />
        <form noValidate onSubmit={enviar} className="flex flex-col gap-5">
          <Campo rotulo="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} autoComplete="name" obrigatorio />
          <Campo rotulo="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} autoComplete="email" inputMode="email" obrigatorio />
          {pedeSenha && (
            <CampoSenha rotulo="Senha atual" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} erro={erros.senhaAtual} autoComplete="current-password" ajuda="Pedimos a senha porque este e-mail é o que você usa para entrar." />
          )}
          <Campo
            rotulo="Celular com DDD"
            type="tel"
            value={telefone}
            onChange={(e) => setTelefone(mascararCelular(e.target.value))}
            erro={erros.telefone}
            autoComplete="tel-national"
            inputMode="tel"
            ajuda="Exemplo: (81) 99999-9999"
            obrigatorio
          />
          {sessao.assinante && (
            <Campo
              rotulo="CPF ou CNPJ"
              value={cpfCnpj}
              onChange={(e) => setCpfCnpj(mascararDocumento(e.target.value))}
              erro={erros.cpfCnpj}
              inputMode="numeric"
              autoComplete="off"
              ajuda="Necessário para emitir cobranças. Fica guardado com segurança e não aparece em listas públicas."
            />
          )}
          {resultado && (
            <Alerta tom={resultado.tom} titulo={resultado.tom === 'sucesso' ? 'Pronto' : 'Não foi possível salvar'} urgente={resultado.tom === 'erro'}>
              {resultado.texto}
            </Alerta>
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Botao type="submit" icone={Save} carregando={salvando} textoCarregando="Salvando..." disabled={offline}>
              Salvar alterações
            </Botao>
            <Botao type="button" variante="secundario" onClick={() => void navegar('/app/perfil')}>
              Cancelar
            </Botao>
          </div>
        </form>
      </div>
      <DialogoConfirmacao
        aberto={confirmarContato}
        aoFechar={() => setConfirmarContato(false)}
        aoConfirmar={() => void salvar()}
        titulo={mudouEmail ? 'Confirmar a troca de e-mail?' : 'Confirmar a troca de celular?'}
        mensagem={contaReal ? (mudouEmail ? `Você vai passar a entrar no aplicativo com ${normalizarEmail(email)}. Confira se está escrito certo.` : `Seu celular passa a ser ${telefone}. Confira se está escrito certo.`) : `Na versão final, enviaremos um código para o novo ${mudouEmail ? 'e-mail' : 'celular'} para confirmar que ele é seu. Nesta demonstração, nenhuma mensagem é enviada e a troca vale na hora.`}
        textoConfirmar="Confirmar troca"
        textoCancelar="Voltar"
        carregando={salvando}
      />
    </>
  );
}

/**
 * A74 Preferências de notificações (PROMPT 08, seção 35). Ofertas começam desligadas; avisos
 * da conta ficam sempre ligados no aplicativo. Nada é enviado na Fase 1.
 */
export function PreferenciasNotificacoes() {
  const { titularId } = useSessao();
  const [preferencias, mudar] = usePreferenciasNotificacao(titularId ?? '');
  const [salvo, setSalvo] = useState<boolean | null>(null);
  const atual = normalizarNotificacoes(preferencias);

  const alternar = (categoria: string, canal: Canal, ligado: boolean) => {
    const anterior = atual[categoria];
    if (!anterior) return;
    const guardou = mudar(normalizarNotificacoes({ ...atual, [categoria]: { ...anterior, [canal]: ligado } }));
    setSalvo(guardou);
    if (guardou && titularId) void registrarAlteracaoPreferencia(titularId, categoria, canal, ligado);
  };

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil" />} titulo="Preferências de notificações" descricao="Escolha o que você quer receber e por onde. Você pode mudar quando quiser." />
      <div className="flex flex-col gap-6">
        <AvisoDemonstracao>Nesta versão, nenhuma mensagem é enviada por e-mail ou WhatsApp. Suas escolhas ficam guardadas neste aparelho para quando os envios começarem.</AvisoDemonstracao>
        <p role="status" className="text-apoio">
          {salvo === true ? 'Preferência guardada.' : salvo === false ? 'Não foi possível guardar neste aparelho. Tente de novo.' : ''}
        </p>
        {CATEGORIAS_NOTIFICACAO.map((c) => (
          <fieldset key={c.id} className="flex flex-col gap-2 rounded-grande border border-borda bg-card p-5">
            <legend className="float-left mb-1 w-full text-titulo-item font-semibold">{c.titulo}</legend>
            <p className="clear-both text-texto-secundario">{c.finalidade}</p>
            {c.operacional && <p className="text-apoio">Aviso importante da sua conta. No aplicativo fica sempre ligado.</p>}
            {c.comercial && <p className="text-apoio">Só chega se você ligar.</p>}
            <div className="flex flex-col">
              {CANAIS.map((canal) => {
                const travado = c.operacional && canal.id === 'app';
                return (
                  <CaixaSelecao
                    key={canal.id}
                    rotulo={canal.titulo}
                    checked={atual[c.id]?.[canal.id] ?? false}
                    disabled={travado}
                    descricao={travado ? 'Sempre ligado' : undefined}
                    onChange={(e) => alternar(c.id, canal.id, e.target.checked)}
                  />
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </>
  );
}

const TIPO_CONTA = { assinante: 'Assinante', administrador: 'Equipe do 365', master: 'Operação da plataforma' } as const;

/**
 * A76 e A77 Segurança e privacidade (PROMPT 08, seção 37): senha, conta, sessão, documentos,
 * cópia dos dados e pedido de exclusão. Excluir a conta é diferente de cancelar a assinatura.
 */
export function SegurancaPrivacidade() {
  const { sessao, titularId, sair, suporte } = useSessao();
  const { estado } = useConexao();
  const navegar = useNavigate();
  const usuarioId = sessao?.usuario.id ?? '';
  const exclusao = useConsulta(async () => (usuarioId ? obterSolicitacaoExclusao(usuarioId) : null), [usuarioId]);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  if (!sessao) return null;
  const offline = estado === 'offline';

  const exportar = async () => {
    setAviso(null);
    try {
      const json = await montarExportacaoConta(sessao, titularId ?? sessao.usuario.id);
      salvarNoAparelho(`meus-dados-365-${dataCivil()}.json`, json, 'application/json');
      setAviso('A cópia dos seus dados foi salva neste aparelho.');
    } catch {
      setAviso('Não foi possível gerar a cópia agora. Tente de novo.');
    }
  };
  const pedirExclusao = async () => {
    setProcessando(true);
    try {
      await solicitarExclusao(usuarioId);
      exclusao.recarregar();
    } finally {
      setProcessando(false);
      setConfirmarExclusao(false);
    }
  };
  const desistir = async () => {
    setProcessando(true);
    try {
      await desistirExclusao(usuarioId);
      exclusao.recarregar();
    } finally {
      setProcessando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil" />} titulo="Segurança e privacidade" />
      <div className="flex flex-col gap-10">
        <AlterarSenha usuarioId={usuarioId} offline={offline} />

        {segundoFatorDisponivel() && <SegundoFator />}

        <section aria-labelledby="sec-conta" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-conta" titulo="Sua conta" />
          <ListaDados
            rotulo="Sua conta"
            itens={[
              { rotulo: 'E-mail de acesso', valor: sessao.usuario.email },
              sessao.usuario.telefone ? { rotulo: 'Celular', valor: formatarTelefone(sessao.usuario.telefone) } : null,
              { rotulo: 'Tipo de conta', valor: TIPO_CONTA[sessao.usuario.tipo] },
              sessao.assinante ? { rotulo: 'Número de assinante', valor: sessao.assinante.numeroPublico } : null,
              { rotulo: 'Conta criada em', valor: formatarData(sessao.usuario.criadoEm) },
            ]}
          />
        </section>

        <section aria-labelledby="sec-sessao" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-sessao" titulo="Onde sua conta está conectada" />
          <ListaDados itens={[{ rotulo: 'Este aparelho', valor: `Conectado desde ${formatarDataHora(sessao.iniciadaEm)}` }]} />
          <p className="text-apoio text-texto-secundario">Por enquanto, o 365 mostra apenas este aparelho.</p>
          {!suporte && (
            <Botao variante="secundario" icone={LogOut} larguraTotal onClick={() => setConfirmarSaida(true)}>
              Sair deste aparelho
            </Botao>
          )}
        </section>

        <section aria-labelledby="sec-documentos" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-documentos" titulo="Privacidade" />
          <ListaAtalhos
            rotulo="Documentos e preferências de privacidade"
            itens={[
              { para: '/termos', titulo: 'Termos de uso', icone: FileText },
              { para: '/privacidade', titulo: 'Política de privacidade', icone: ShieldCheck },
              { para: '/app/diario/privacidade', titulo: 'Privacidade do diário', descricao: 'Quem pode ver e como proteger seus registros', icone: NotebookPen },
            ]}
          />
          <details className="rounded-grande border border-borda bg-card p-4">
            <summary className="flex toque-minimo cursor-pointer items-center rounded-medio font-semibold foco-visivel">Créditos das fotografias</summary>
            <div className="flex flex-col gap-3 pt-3 text-apoio text-texto-secundario">
              <p>As fotografias das capas foram recortadas e reduzidas para o aplicativo.</p>
              {CREDITOS_FOTOS.map((grupo) => (
                <p key={grupo.colecao}>
                  Coleção {grupo.colecao}, licença{' '}
                  <a href={grupo.licenca.url} target="_blank" rel="noreferrer" className="font-semibold text-link underline underline-offset-4 foco-visivel">
                    {grupo.licenca.nome}
                  </a>
                  : {grupo.autores.join(', ')}.
                </p>
              ))}
            </div>
          </details>
        </section>

        <section aria-labelledby="sec-copia" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-copia" titulo="Cópia dos seus dados" descricao="Conta, assinatura, pagamentos, favoritos e progresso. Diário e planner têm exportação própria." />
          <Botao variante="secundario" icone={Download} larguraTotal onClick={() => void exportar()}>
            Baixar uma cópia dos meus dados
          </Botao>
          <BotaoLink to="/app/diario/exportar" variante="terciario">
            Exportar diário e planner
          </BotaoLink>
          <p role="status" className="text-apoio">
            {aviso}
          </p>
        </section>

        <section aria-labelledby="sec-exclusao" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-exclusao" titulo="Excluir minha conta" />
          <ul className="flex list-disc flex-col gap-2 pl-6 marker:text-destaque">
            <li>Excluir a conta é diferente de cancelar a assinatura.</li>
            <li>Com a exclusão, seu diário, planner, favoritos e histórico são apagados.</li>
            <li>A exclusão definitiva só acontece depois de uma nova confirmação.</li>
            <li>Alguns registros, como pagamentos, podem precisar ser guardados pelo tempo que a lei exigir.</li>
          </ul>
          {exclusao.dados ? (
            <>
              <Alerta tom="atencao" titulo="Pedido de exclusão registrado">
                Registrado em {formatarData(exclusao.dados.solicitadaEm)}. Nesta versão de demonstração, o pedido fica guardado só neste aparelho: nada é excluído e nada é enviado.
              </Alerta>
              <Botao variante="secundario" icone={Undo2} larguraTotal onClick={() => void desistir()} carregando={processando} textoCarregando="Desfazendo...">
                Desistir do pedido
              </Botao>
            </>
          ) : (
            <Botao variante="critico" icone={Trash2} larguraTotal onClick={() => setConfirmarExclusao(true)} disabled={offline || exclusao.situacao !== 'sucesso'}>
              Pedir a exclusão da minha conta
            </Botao>
          )}
        </section>
      </div>
      <DialogoConfirmacao
        aberto={confirmarExclusao}
        aoFechar={() => setConfirmarExclusao(false)}
        aoConfirmar={() => void pedirExclusao()}
        titulo="Pedir a exclusão da conta?"
        mensagem="O pedido fica registrado e a exclusão definitiva só acontece depois de uma nova confirmação. Nesta versão de demonstração, nada é excluído e nada é enviado."
        textoConfirmar="Pedir exclusão"
        textoCancelar="Manter minha conta"
        critico
        carregando={processando}
      />
      <DialogoConfirmacao
        aberto={confirmarSaida}
        aoFechar={() => setConfirmarSaida(false)}
        aoConfirmar={() => void sair().then(() => navegar('/', { replace: true }))}
        titulo="Sair deste aparelho?"
        mensagem="Você pode entrar de novo quando quiser. Os downloads e registros guardados neste aparelho continuam aqui."
        textoConfirmar="Sair"
        textoCancelar="Continuar no aplicativo"
      />
    </>
  );
}

function AlterarSenha({ usuarioId, offline }: { usuarioId: string; offline: boolean }) {
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [repetir, setRepetir] = useState('');
  const [erros, setErros] = useState<Partial<Record<'atual' | 'nova' | 'repetir', string>>>({});
  const [salvando, setSalvando] = useState(false);
  const [pronto, setPronto] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setPronto(false);
    const novos = {
      atual: atual ? undefined : 'Escreva sua senha atual.',
      nova: validarSenhaNova(nova) ?? undefined,
      repetir: nova === repetir ? undefined : 'As senhas não são iguais. Escreva a mesma senha nos dois campos.',
    };
    setErros(novos);
    if (novos.atual || novos.nova || novos.repetir || offline) return;
    setSalvando(true);
    try {
      await alterarSenha(usuarioId, atual, nova);
      setAtual('');
      setNova('');
      setRepetir('');
      setPronto(true);
    } catch (erro) {
      setErros(erro instanceof ErroAcesso && erro.motivo === 'credenciais' ? { atual: 'A senha atual não confere. Confira e tente de novo.' } : { nova: mensagemDeErro(erro) });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <section aria-labelledby="sec-senha" className="flex flex-col gap-3">
      <CabecalhoSecao id="sec-senha" titulo="Alterar senha" />
      <AvisoSemInternet mensagem="Para alterar a senha, é preciso estar conectado." />
      <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-col gap-4">
        <CampoSenha rotulo="Senha atual" value={atual} onChange={(e) => setAtual(e.target.value)} erro={erros.atual} autoComplete="current-password" />
        <CampoSenha rotulo="Nova senha" value={nova} onChange={(e) => setNova(e.target.value)} erro={erros.nova} autoComplete="new-password" ajuda="Pelo menos 8 caracteres." />
        <CampoSenha rotulo="Repita a nova senha" value={repetir} onChange={(e) => setRepetir(e.target.value)} erro={erros.repetir} autoComplete="new-password" />
        {pronto && (
          <Alerta tom="sucesso" titulo="Senha alterada">
            Use a nova senha na próxima vez que entrar.
          </Alerta>
        )}
        <Botao type="submit" icone={KeyRound} carregando={salvando} textoCarregando="Salvando..." disabled={offline}>
          Alterar senha
        </Botao>
      </form>
    </section>
  );
}
