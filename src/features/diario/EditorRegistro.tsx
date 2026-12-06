import { useEffect, useId, useRef, useState } from 'react';
import { CloudOff, HardDrive, Save } from 'lucide-react';
import { useBlocker } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { AreaTexto, Campo } from '@/components/ui/Campo';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { registrarOcorrencia } from '@/services/diagnostico';
import { novoId, obterRascunho, removerRascunho, salvarRascunho, salvarRegistro } from '@/services/diario';
import type { RegistroDiario, TipoRegistroDiario, VinculoRegistro } from '@/types';
import { formatarDataExtenso, formatarDataHora, deDataCivil } from '@/utils/formatacao';

export interface ValoresIniciais {
  tipo: TipoRegistroDiario;
  titulo: string;
  texto: string;
  data: string;
  pergunta: RegistroDiario['pergunta'];
  vinculo: VinculoRegistro | null;
}

interface Props {
  /** Registro existente (edição) ou null (novo). */
  registro: RegistroDiario | null;
  inicial: ValoresIniciais;
  /** Identifica o rascunho deste editor, por exemplo "novo-livre-2026-12-06" ou "editar-<id>". */
  chaveRascunho: string;
  rotuloTexto: string;
  comTitulo?: boolean;
  textoSalvar?: string;
  aoSalvar: (registro: RegistroDiario) => void;
}

type Estado = 'inicial' | 'editando' | 'rascunho' | 'salvando' | 'salvo' | 'falha';

/**
 * Editor único do diário: escrita livre, resposta à pergunta, reflexão de jornada e gratidão
 * (PROMPT 07, seções 8 e 28). Guarda rascunho sozinho neste aparelho enquanto a pessoa
 * escreve; ao sair com alterações não salvas, pergunta antes. Sem barra de formatação.
 */
export function EditorRegistro({ registro, inicial, chaveRascunho, rotuloTexto, comTitulo = true, textoSalvar = 'Salvar anotação', aoSalvar }: Props) {
  const { sessao, assinatura } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const { estado: conexao } = useConexao();
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [texto, setTexto] = useState(inicial.texto);
  const [estado, setEstado] = useState<Estado>('inicial');
  const [recuperado, setRecuperado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const idAjuda = useId();
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Liberado logo após salvar, antes de navegar (o estado ainda não renderizou). */
  const saindo = useRef(false);
  const alterado = titulo !== inicial.titulo || texto !== inicial.texto;
  const pendente = alterado && estado !== 'salvo' && estado !== 'salvando';

  // Rascunho anterior: recupera o que a pessoa escrevia, com aviso e opção de descartar.
  useEffect(() => {
    if (!assinanteId) return;
    let ativo = true;
    void obterRascunho(assinanteId, chaveRascunho)
      .then((r) => {
        if (!ativo || !r || (r.texto === inicial.texto && r.titulo === inicial.titulo)) return;
        setTitulo(r.titulo);
        setTexto(r.texto);
        setRecuperado(true);
        setEstado('rascunho');
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
    // Só ao abrir o editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinanteId, chaveRascunho]);

  const agendarRascunho = (novoTitulo: string, novoTexto: string) => {
    setEstado('editando');
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      void salvarRascunho(assinanteId, { chave: chaveRascunho, registroId: registro?.id ?? null, tipo: inicial.tipo, titulo: novoTitulo, texto: novoTexto, data: inicial.data, pergunta: inicial.pergunta, vinculo: inicial.vinculo, atualizadoEm: new Date().toISOString() })
        .then(() => setEstado((e) => (e === 'editando' ? 'rascunho' : e)))
        .catch(() => {
          setEstado('falha');
          registrarOcorrencia({ tipo: 'falha_salvamento_local', assinanteId, planoId: assinatura?.planoId ?? null, codigo: 'diario_rascunho' });
        });
    }, 700);
  };
  useEffect(() => () => clearTimeout(espera.current), []);

  // Fechar a aba com alterações não salvas: o navegador pergunta.
  useEffect(() => {
    if (!pendente) return undefined;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [pendente]);
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => !saindo.current && pendente && currentLocation.pathname !== nextLocation.pathname);

  const salvar = async () => {
    if (!texto.trim()) {
      setErro('Escreva alguma coisa antes de salvar.');
      return;
    }
    setErro(null);
    setEstado('salvando');
    clearTimeout(espera.current);
    const agora = new Date().toISOString();
    const final: RegistroDiario = {
      id: registro?.id ?? novoId(),
      tipo: inicial.tipo,
      titulo: comTitulo && titulo.trim() ? titulo.trim() : null,
      texto: texto.trim(),
      data: registro?.data ?? inicial.data,
      pergunta: registro?.pergunta ?? inicial.pergunta,
      vinculo: registro?.vinculo ?? inicial.vinculo,
      criadoEm: registro?.criadoEm ?? agora,
      atualizadoEm: agora,
    };
    try {
      await salvarRegistro(assinanteId, final);
      await removerRascunho(assinanteId, chaveRascunho).catch(() => undefined);
      setEstado('salvo');
      saindo.current = true;
      aoSalvar(final);
    } catch {
      setEstado('falha');
      registrarOcorrencia({ tipo: 'falha_salvamento_local', assinanteId, planoId: assinatura?.planoId ?? null, codigo: 'diario_salvar' });
    }
  };

  const descartar = async () => {
    await removerRascunho(assinanteId, chaveRascunho).catch(() => undefined);
    setTitulo(inicial.titulo);
    setTexto(inicial.texto);
    setRecuperado(false);
    setEstado('inicial');
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void salvar();
      }}
    >
      <p className="text-apoio text-texto-secundario first-letter:uppercase">
        {formatarDataExtenso(deDataCivil(registro?.data ?? inicial.data))}
        {registro ? ` · Criado em ${formatarDataHora(registro.criadoEm)}${registro.atualizadoEm !== registro.criadoEm ? ` · Alterado em ${formatarDataHora(registro.atualizadoEm)}` : ''}` : ''}
      </p>
      {recuperado && (
        <Alerta
          tom="informacao"
          titulo="Recuperamos o que você estava escrevendo"
          acao={
            <Botao variante="terciario" tamanho="compacto" onClick={() => void descartar()}>
              Descartar rascunho
            </Botao>
          }
        >
          O texto ficou guardado neste aparelho. Continue de onde parou.
        </Alerta>
      )}
      {comTitulo && (
        <Campo
          rotulo="Título (opcional)"
          value={titulo}
          maxLength={120}
          onChange={(e) => {
            setTitulo(e.target.value);
            agendarRascunho(e.target.value, texto);
          }}
        />
      )}
      <AreaTexto
        rotulo={rotuloTexto}
        value={texto}
        rows={10}
        erro={erro ?? undefined}
        aria-describedby={idAjuda}
        className="min-h-64 text-leitura"
        onChange={(e) => {
          setTexto(e.target.value);
          agendarRascunho(titulo, e.target.value);
        }}
      />
      <p id={idAjuda} className="text-legenda text-texto-secundario">
        Só você vê o que escreve aqui. Enquanto você escreve, um rascunho fica guardado neste aparelho.
      </p>
      {conexao === 'offline' && (
        <p className="inline-flex items-center gap-2 font-semibold" role="status">
          <CloudOff aria-hidden size={20} className="shrink-0 text-destaque" /> Você está sem internet. Pode escrever e salvar normalmente: tudo fica neste aparelho.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Botao type="submit" icone={Save} carregando={estado === 'salvando'} textoCarregando="Salvando...">
          {textoSalvar}
        </Botao>
        <EstadoSalvamento estado={estado} />
      </div>
      {estado === 'falha' && (
        <Alerta tom="erro" titulo="Não foi possível salvar. Tente novamente.">
          Seu texto continua aqui na tela. Se o problema continuar, verifique se o aparelho tem espaço livre.
        </Alerta>
      )}
      <DialogoConfirmacao
        aberto={bloqueio.state === 'blocked'}
        aoFechar={() => bloqueio.reset?.()}
        aoConfirmar={() => bloqueio.proceed?.()}
        titulo="Sair sem salvar?"
        mensagem="O que você escreveu fica guardado como rascunho neste aparelho, e você pode continuar depois."
        textoConfirmar="Sair"
        textoCancelar="Continuar escrevendo"
      />
    </form>
  );
}

/** Estado do que está na tela, em linguagem simples. Nunca diz "sincronizado" (Fase 1). */
function EstadoSalvamento({ estado }: { estado: Estado }) {
  const texto = { inicial: null, editando: 'Alterações ainda não salvas', rascunho: 'Rascunho guardado neste aparelho', salvando: null, salvo: 'Anotação salva neste aparelho.', falha: null }[estado];
  if (!texto) return null;
  return (
    <span role="status" className="inline-flex items-center gap-2 text-apoio text-texto-secundario">
      <HardDrive aria-hidden size={18} className="shrink-0" /> {texto}
    </span>
  );
}
