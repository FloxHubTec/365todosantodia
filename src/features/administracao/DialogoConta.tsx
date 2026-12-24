/** Editar, suspender, liberar e excluir contas. Usado em Usuários e na gestão de assinantes. */
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { Campo } from '@/components/ui/Campo';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { editarConta, mudarConta, type ContaPlataforma } from '@/services/governanca';
import type { AcaoConta } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { useOperador } from './comum';

type Pessoa = Pick<ContaPlataforma, 'usuarioId' | 'nome' | 'email'>;

export const TEXTO_ACAO_CONTA: Record<AcaoConta, { titulo: string; mensagem: string; feito: [uma: string, varias: string] }> = {
  suspender: { titulo: 'Suspender', mensagem: 'A pessoa não consegue mais entrar. Nada é apagado e você pode liberar de novo quando quiser. A cobrança e o plano não mudam.', feito: ['Conta suspensa.', 'Contas suspensas.'] },
  liberar: { titulo: 'Liberar', mensagem: 'A pessoa volta a entrar com a mesma senha, com o plano ou a função que já tinha.', feito: ['Conta liberada.', 'Contas liberadas.'] },
  excluir: { titulo: 'Excluir', mensagem: 'Sai do sistema e do banco de dados. Não dá para desfazer.', feito: ['Conta excluída.', 'Contas excluídas.'] },
};

/** Confirmação simples, com Sim e Cancelar. O histórico registra quem fez e quando. */
export function DialogoConta({ pessoas, acao, aoFechar, aoFeito }: { pessoas: Pessoa[]; acao: AcaoConta; aoFechar: () => void; aoFeito: () => void }) {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  // Fixada ao abrir: a janela age exatamente sobre os nomes que mostrou.
  const [alvos, setAlvos] = useState(pessoas);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const texto = TEXTO_ACAO_CONTA[acao];
  const varias = alvos.length > 1;
  const confirmar = async () => {
    setErro(null);
    setEnviando(true);
    let restantes = alvos;
    try {
      for (const p of alvos) {
        await mudarConta(operador, p, acao, `${texto.titulo}: confirmado na tela.`, p.email);
        restantes = restantes.filter((r) => r.usuarioId !== p.usuarioId);
      }
      mostrar({ tom: 'sucesso', mensagem: texto.feito[varias ? 1 : 0] });
      aoFeito();
      aoFechar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      // O que já foi feito sai da lista; Sim tenta de novo só com quem falta.
      if (restantes.length < alvos.length) aoFeito();
      setAlvos(restantes);
      setEnviando(false);
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={`Deseja mesmo ${acao} ${varias ? `estas ${alvos.length} contas` : 'esta conta'}?`}
      descricao={texto.mensagem}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" variante={acao === 'liberar' ? 'primario' : 'critico'} onClick={() => void confirmar()} carregando={enviando}>
            Sim
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-1 text-admin-corpo">
          {alvos.map((p) => (
            <li key={p.usuarioId} className="wrap-anywhere">
              <span className="font-semibold">{p.nome}</span> ({p.email})
            </li>
          ))}
        </ul>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível concluir" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

/** Corrige nome e celular. */
export function DialogoEditarConta({ conta, aoFechar, aoFeito }: { conta: Pessoa & Pick<ContaPlataforma, 'tipo' | 'telefone'>; aoFechar: () => void; aoFeito: () => void }) {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [nome, setNome] = useState(conta.nome);
  const [telefone, setTelefone] = useState(conta.telefone);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const salvar = async () => {
    setErro(null);
    setEnviando(true);
    try {
      await editarConta(operador, conta, { nome, telefone });
      mostrar({ tom: 'sucesso', mensagem: 'Dados atualizados.' });
      aoFeito();
      aoFechar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      setEnviando(false);
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={`Editar: ${conta.nome}`}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={enviando}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo tamanho="admin" rotulo="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoComplete="off" obrigatorio />
        <Campo tamanho="admin" type="tel" rotulo="Celular com DDD" value={telefone} onChange={(e) => setTelefone(e.target.value)} autoComplete="off" />
        <p className="text-admin-corpo text-texto-secundario">
          E-mail de entrada: {conta.email}. {conta.tipo === 'administrador' ? 'Para trocar o e-mail ou a função, use "Mudar função".' : 'Só a própria pessoa troca, em Meus dados, com a senha dela.'}
        </p>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

/** Botão Excluir ao lado de cada pessoa. Só o ADM Master vê; o servidor confere de novo. */
export function BotaoExcluirAssinante({ usuarioId, nome, email, aoExcluir }: Pessoa & { aoExcluir: () => void }) {
  const operador = useOperador();
  const [aberto, setAberto] = useState(false);
  if (operador?.perfil !== 'master' || operador.autor.id === usuarioId) return null;
  return (
    <>
      <Botao tamanho="adminPequeno" variante="critico" icone={Trash2} onClick={() => setAberto(true)} aria-label={`Excluir ${nome}`}>
        Excluir
      </Botao>
      {aberto && <DialogoConta pessoas={[{ usuarioId, nome, email }]} acao="excluir" aoFechar={() => setAberto(false)} aoFeito={aoExcluir} />}
    </>
  );
}

type PessoaMarcada = Pessoa & Pick<ContaPlataforma, 'telefone' | 'situacao'>;

/** Ações sobre as pessoas marcadas que aparecem na página. Editar vale para uma por vez. */
export function AcoesMarcados({ pessoas, aoFeito }: { pessoas: PessoaMarcada[]; aoFeito: (excluidas: boolean) => void }) {
  const operador = useOperador();
  const [mudando, setMudando] = useState<{ acao: AcaoConta; pessoas: Pessoa[] } | null>(null);
  const [editando, setEditando] = useState<PessoaMarcada | null>(null);
  if (operador?.perfil !== 'master') return null;
  const alteraveis = pessoas.filter((p) => p.usuarioId !== operador.autor.id);
  const ativas = alteraveis.filter((p) => p.situacao === 'ativa');
  const suspensas = alteraveis.filter((p) => p.situacao === 'suspensa');
  const unica = alteraveis.length === 1 ? alteraveis[0] : undefined;
  return (
    <>
      {unica && (
        <Botao tamanho="adminPequeno" variante="secundario" icone={Pencil} onClick={() => setEditando(unica)}>
          Editar
        </Botao>
      )}
      {ativas.length > 0 && (
        <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setMudando({ acao: 'suspender', pessoas: ativas })}>
          Suspender
        </Botao>
      )}
      {suspensas.length > 0 && (
        <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setMudando({ acao: 'liberar', pessoas: suspensas })}>
          Liberar
        </Botao>
      )}
      {alteraveis.length > 0 && (
        <Botao tamanho="adminPequeno" variante="critico" icone={Trash2} onClick={() => setMudando({ acao: 'excluir', pessoas: alteraveis })}>
          Excluir
        </Botao>
      )}
      {mudando && <DialogoConta pessoas={mudando.pessoas} acao={mudando.acao} aoFechar={() => setMudando(null)} aoFeito={() => aoFeito(mudando.acao === 'excluir')} />}
      {editando && <DialogoEditarConta conta={{ ...editando, tipo: 'assinante' }} aoFechar={() => setEditando(null)} aoFeito={() => aoFeito(false)} />}
    </>
  );
}
