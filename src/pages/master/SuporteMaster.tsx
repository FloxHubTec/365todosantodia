/**
 * C31 · Central de suporte técnico do ADM Master (PROMPT 09, seções 27, 32 a 34; versão
 * completa no PROMPT 14). Fila da FloxHub e prévias de "visualizar como", somente leitura e
 * registradas. Nunca pede senha, nunca mostra diário, registros emocionais, senhas ou cartão.
 */
import { Eye, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { NOME_ACAO } from '@/config/modulos';
import { SeloSituacao, useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { consultarCRM } from '@/services/gestao';
import { listarChamadosAdmin } from '@/services/suporte';
import { listarAdministradoresParaPrevia, previaAdministrador, previaAssinante } from '@/services/visualizarComo';
import { mensagemDeErro } from '@/types/erros';
import { formatarData, formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { CATEGORIA_CHAMADO, STATUS_CHAMADO } from '@/utils/suporte';
import { AbrirSessaoSuporte, SessoesRecentes } from './SessaoSuporte';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

export function SuporteMaster() {
  return (
    <>
      <CabecalhoPagina variante="admin" icone={ShieldCheck} titulo="Central de suporte técnico" descricao="Pedidos encaminhados à FloxHub, prévias e sessões de suporte com as telas reais. Tudo aqui é somente leitura e fica registrado." />
      <div className="flex flex-col gap-12">
        <FilaFloxhub />
        <PreviaAssinante />
        <PreviaAdministrador />
        <SessoesRecentes />
      </div>
    </>
  );
}

function FilaFloxhub() {
  const operador = useOperador();
  const consulta = useConsulta(() => listarChamadosAdmin(operador, { grupoStatus: 'com_floxhub' }), [operador]);
  return (
    <section aria-labelledby="fila" className="flex flex-col gap-3">
      <CabecalhoSecao variante="admin" id="fila" titulo="Com a FloxHub" descricao="Encaminhados pela equipe 365 ou em análise técnica." acao={<Link to="/admin/suporte/solicitacoes?grupoStatus=com_floxhub" className={link}>Abrir na lista completa</Link>} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a fila" aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Pedidos com a FloxHub"
          colunas={[
            { chave: 'numero', titulo: 'Pedido', cabecalhoLinha: true, render: (l) => <Link to={`/admin/suporte/${l.chamado.id}`} className={link}>{l.chamado.numero}</Link> },
            { chave: 'assunto', titulo: 'Assunto', render: (l) => l.chamado.assunto },
            { chave: 'categoria', titulo: 'Categoria', render: (l) => CATEGORIA_CHAMADO[l.chamado.categoria] },
            { chave: 'pessoa', titulo: 'Pessoa', render: (l) => `${l.nome} (${l.numeroAssinante})` },
            { chave: 'situacao', titulo: 'Situação', render: (l) => <SeloStatus tom={STATUS_CHAMADO[l.chamado.status].tom} tamanho="admin">{STATUS_CHAMADO[l.chamado.status].texto}</SeloStatus> },
            { chave: 'atualizado', titulo: 'Atualizado', render: (l) => formatarDataHora(l.chamado.atualizadoEm) },
          ]}
          itens={consulta.dados?.linhas ?? []}
          chaveItem={(l) => l.chamado.id}
          carregando={consulta.situacao === 'carregando'}
          vazio={<EstadoVazio titulo="Nenhum pedido com a FloxHub agora" />}
        />
      )}
    </section>
  );
}

function PreviaAssinante() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const termo = parametros.get('buscar') ?? '';
  const escolhido = parametros.get('assinante');
  const busca = useConsulta(() => (termo.trim().length >= 2 ? consultarCRM(operador, { criterios: { busca: termo }, campo: 'nome', direcao: 'asc', pagina: 1, tamanho: 8 }) : Promise.resolve(null)), [operador, termo]);
  const previa = useConsulta(() => (escolhido ? previaAssinante(operador, escolhido) : Promise.resolve(null)), [operador, escolhido]);
  const definir = (k: string, v: string | null) => {
    const novos = new URLSearchParams(parametros);
    if (v) novos.set(k, v);
    else novos.delete(k);
    setParametros(novos, { replace: true });
  };
  const p = previa.dados;

  return (
    <section aria-labelledby="ver-assinante" className="flex flex-col gap-4">
      <CabecalhoSecao variante="admin" id="ver-assinante" titulo="Visualizar como assinante" descricao="Resumo do que a pessoa vê, pelas mesmas regras do aplicativo, e sessão de suporte com as telas reais." />
      <CampoBusca tamanho="admin" rotulo="Buscar assinante" placeholder="Nome, e-mail, número ou código técnico" valorInicial={termo} aoBuscar={(t) => definir('buscar', t.trim() || null)} />
      {busca.dados && (
        <ul className="flex flex-col gap-1" aria-label="Resultados">
          {busca.dados.itens.length === 0 && <li className="text-admin-corpo">Ninguém encontrado.</li>}
          {busca.dados.itens.map((r) => (
            <li key={r.assinante.id}>
              <button type="button" onClick={() => definir('assinante', r.assinante.id)} aria-pressed={escolhido === r.assinante.id} className="inline-flex min-h-10 items-center gap-2 rounded-pequeno px-2 text-admin-corpo foco-visivel hover:bg-fundo-secundario">
                <Eye aria-hidden size={16} />
                <span className="font-semibold">{r.assinante.nome}</span> {r.assinante.numeroPublico}
              </button>
            </li>
          ))}
        </ul>
      )}
      {previa.situacao === 'erro' && <Alerta tom="erro" titulo="Não foi possível abrir a prévia">{mensagemDeErro(previa.erro)}</Alerta>}
      {escolhido && previa.situacao === 'carregando' && <Carregando />}
      {p && (
        <div className="flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label={`Prévia de ${p.registro.assinante.nome}`}>
          <Alerta tom="informacao" titulo="Sessão de suporte, somente leitura">
            Esta prévia não entra na conta da pessoa, não registra consumo e foi anotada no registro de operações. Diário, registros emocionais, senhas e dados de cartão não aparecem.
          </Alerta>
          <dl className="grid gap-3 text-admin-corpo tablet:grid-cols-2 notebook:grid-cols-3">
            <div><dt className="text-texto-secundario">Pessoa</dt><dd className="min-w-0 font-semibold wrap-anywhere">{p.registro.assinante.nome} · {p.registro.assinante.numeroPublico}</dd></div>
            <div><dt className="text-texto-secundario">Plano contratado</dt><dd className="min-w-0 font-semibold wrap-anywhere">{p.registro.plano?.nome ?? 'Sem plano'}{p.registro.assinatura?.condicoes ? `, versão ${p.registro.assinatura.condicoes.planoVersao}` : ''}</dd></div>
            <div><dt className="text-texto-secundario">Situação da assinatura</dt><dd><SeloSituacao assinatura={p.registro.assinatura} /></dd></div>
            <div><dt className="text-texto-secundario">Válida até</dt><dd className="min-w-0 font-semibold wrap-anywhere">{p.registro.assinatura ? formatarData(p.registro.assinatura.vencimento) : 'Não se aplica'}</dd></div>
            <div><dt className="text-texto-secundario">Conteúdos disponíveis</dt><dd className="min-w-0 font-semibold wrap-anywhere">{formatarNumero(p.elegiveis.conteudos)} conteúdos e {formatarNumero(p.elegiveis.jornadas)} coleções</dd></div>
            <div><dt className="text-texto-secundario">Experiência no aplicativo</dt><dd className="min-w-0 font-semibold wrap-anywhere">{p.avaliacao.acessoConteudo ? 'Todos os módulos de conteúdo abertos' : 'Conteúdos bloqueados; Diário, Planner, Perfil e Planos abertos'}</dd></div>
          </dl>
          {p.registro.plano && (
            <div>
              <h3 className="text-admin-rotulo font-semibold">Benefícios</h3>
              <ul className="list-disc pl-6 text-admin-corpo">{(p.registro.assinatura?.condicoes?.beneficios ?? p.registro.plano.beneficios).map((b) => <li key={b}>{b}</li>)}</ul>
            </div>
          )}
        </div>
      )}
      {p && <AbrirSessaoSuporte tipo="assinante" alvoId={p.registro.assinante.id} rotulo={p.registro.assinante.numeroPublico} />}
    </section>
  );
}

function PreviaAdministrador() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const escolhido = parametros.get('administrador') ?? '';
  const lista = useConsulta(() => listarAdministradoresParaPrevia(operador), [operador]);
  const previa = useConsulta(() => (escolhido ? previaAdministrador(operador, escolhido) : Promise.resolve(null)), [operador, escolhido]);
  const p = previa.dados;

  return (
    <section aria-labelledby="ver-admin" className="flex flex-col gap-4">
      <CabecalhoSecao variante="admin" id="ver-admin" titulo="Visualizar como administrador" descricao="Menu, módulos, ações e restrições efetivos de uma pessoa da equipe. Não permite agir em nome dela nem ampliar permissões." />
      <Seletor
        tamanho="admin"
        rotulo="Administrador"
        opcoes={(lista.dados ?? []).map((x) => ({ valor: x.administrador.id, texto: x.usuario.nome }))}
        opcaoVazia="Escolha"
        value={escolhido}
        onChange={(e) => {
          const novos = new URLSearchParams(parametros);
          if (e.target.value) novos.set('administrador', e.target.value);
          else novos.delete('administrador');
          setParametros(novos, { replace: true });
        }}
      />
      {previa.situacao === 'erro' && <Alerta tom="erro" titulo="Não foi possível abrir a prévia">{mensagemDeErro(previa.erro)}</Alerta>}
      {p && (
        <div className="flex flex-col gap-5 rounded-grande border border-borda bg-superficie p-5" aria-label={`Permissões de ${p.nome}`}>
          <p className="text-admin-corpo">
            <span className="font-semibold">{p.nome}</span> · {p.situacao} · Funções: {p.funcoes.join(', ') || 'nenhuma'} · Finanças: {p.escopoFinanceiro}
          </p>
          <div className="grid gap-5 notebook:grid-cols-2">
            <div>
              <h3 className="mb-2 text-admin-rotulo font-semibold">Menu que a pessoa vê</h3>
              <ul className="list-disc pl-6 text-admin-corpo">{p.menu.map((m) => <li key={`${m.grupo}-${m.titulo}`}>{m.grupo}: {m.titulo}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-admin-rotulo font-semibold">Restrições</h3>
              <ul className="list-disc pl-6 text-admin-corpo">
                {p.negacoes.map((n) => <li key={`${n.modulo}-${n.acao}`}>Negado: {NOME_ACAO[n.acao]} em {n.modulo}. {n.motivo}</li>)}
                <li>Logs e Auditoria, integrações, split e governança: exclusivos do ADM Master.</li>
                <li>Diário, registros emocionais e dados pessoais privados: nunca visíveis.</li>
              </ul>
              <p className="mt-3 text-admin-legenda text-texto-secundario">Mensagem ao tentar algo não liberado: “{p.mensagemNegado}”</p>
            </div>
          </div>
          <Tabela
            legenda={`Permissões efetivas de ${p.nome}`}
            colunas={[
              { chave: 'modulo', titulo: 'Módulo', cabecalhoLinha: true, render: (m) => m.nome },
              { chave: 'acoes', titulo: 'Pode', render: (m) => m.acoes.filter((a) => a.permitida).map((a) => NOME_ACAO[a.acao]).join(', ') },
              { chave: 'nao', titulo: 'Não pode', render: (m) => m.acoes.filter((a) => !a.permitida).map((a) => NOME_ACAO[a.acao]).join(', ') || 'Nada a restringir' },
            ]}
            itens={p.modulos}
            chaveItem={(m) => m.modulo}
            vazio={<EstadoVazio titulo="Sem módulos liberados" />}
          />
        </div>
      )}
      {p && escolhido && <AbrirSessaoSuporte tipo="administrador" alvoId={escolhido} rotulo={p.nome} />}
    </section>
  );
}
