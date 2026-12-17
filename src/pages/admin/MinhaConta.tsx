/**
 * B03 · Minha conta administrativa (PROMPT 09). Somente leitura: dados da conta,
 * atalho para trocar a senha e as permissões efetivas que o perfil possui.
 *
 * Não edita nada aqui: a alteração de dados e senha acontece em Minha conta, no
 * aplicativo. A lista usa a mesma resolução de permissões do menu e das rotas.
 */
import { Link } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Carregando } from '@/components/ui/Carregando';
import { Tabela } from '@/components/ui/Tabela';
import { MODULOS, NOME_ACAO } from '@/config/modulos';
import { useSessao } from '@/contexts/SessaoContext';
import { ListaDados } from '@/features/perfil/Blocos';
import { pode } from '@/services/permissoes';
import type { Acao, ModuloChave, PermissaoIndividual } from '@/types';
import { formatarDataHora } from '@/utils/formatacao';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

interface LinhaPermissao {
  modulo: ModuloChave;
  nome: string;
  acoes: Acao[];
}

const TIPO_INDIVIDUAL: Record<PermissaoIndividual['tipo'], string> = {
  concessao: 'Concedida',
  negacao: 'Negada',
};

export function MinhaContaAdministrativa() {
  const { sessao, autorizacao } = useSessao();
  if (!sessao) return <Carregando />;

  const master = sessao.perfil === 'master';
  const funcoes = (autorizacao?.funcoes ?? []).filter((f) => sessao.administrador?.funcaoIds.includes(f.id));
  const individuais = sessao.administrador?.permissoesIndividuais ?? [];

  const linhas: LinhaPermissao[] = master
    ? []
    : (Object.keys(MODULOS) as ModuloChave[])
        .map((modulo) => ({
          modulo,
          nome: MODULOS[modulo].nome,
          acoes: MODULOS[modulo].acoes.filter((acao) => pode(autorizacao, modulo, acao)),
        }))
        .filter((linha) => linha.acoes.length > 0);

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Minha conta administrativa"
        descricao="Seus dados de acesso e o que este perfil pode fazer no painel. Somente leitura: alterações de dados e senha são feitas em Minha conta, no aplicativo."
      />

      <div className="flex flex-col gap-10">
        <section aria-labelledby="sec-conta-dados">
          <CabecalhoSecao variante="admin" id="sec-conta-dados" titulo="Dados da conta" />
          <ListaDados
            itens={[
              { rotulo: 'Nome', valor: sessao.usuario.nome },
              { rotulo: 'E-mail', valor: sessao.usuario.email },
              { rotulo: 'Telefone', valor: sessao.usuario.telefone || 'Não informado' },
              { rotulo: 'Perfil', valor: master ? 'ADM Master FloxHub' : 'Administrador 365' },
              { rotulo: 'Funções', valor: funcoes.length ? funcoes.map((f) => f.nome).join(', ') : master ? 'Acesso integral' : 'Nenhuma função ativa' },
              { rotulo: 'Sessão iniciada em', valor: formatarDataHora(sessao.iniciadaEm) },
            ]}
          />
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/app/perfil/seguranca" className={link}>
              Trocar a senha em Minha conta
            </Link>
            {master && (
              <Link to={`/master/auditoria/linha-do-tempo/${sessao.usuario.id}`} className={link}>
                Ver minhas atividades na auditoria
              </Link>
            )}
          </div>
        </section>

        <section aria-labelledby="sec-conta-permissoes">
          <CabecalhoSecao
            variante="admin"
            id="sec-conta-permissoes"
            titulo="Permissões que você possui"
            descricao="Lidas da mesma regra que decide o menu, as rotas e os botões. A negação individual vence funções e concessões."
          />
          {master ? (
            <Alerta tom="informacao" titulo="ADM Master: acesso integral">
              Esta conta pode todas as ações em todos os módulos. Os módulos exclusivos do ADM Master não podem ser concedidos a outras contas.
            </Alerta>
          ) : (
            <Tabela<LinhaPermissao, 'modulo' | 'acoes'>
              legenda="Permissões que você possui"
              colunas={[
                { chave: 'modulo', titulo: 'Módulo', cabecalhoLinha: true, render: (l) => l.nome },
                { chave: 'acoes', titulo: 'Ações permitidas', render: (l) => l.acoes.map((a) => NOME_ACAO[a]).join(', ') },
              ]}
              itens={linhas}
              chaveItem={(l) => l.modulo}
              vazio="Nenhuma permissão liberada para esta conta."
            />
          )}
        </section>

        {!master && individuais.length > 0 && (
          <section aria-labelledby="sec-conta-individuais">
            <CabecalhoSecao
              variante="admin"
              id="sec-conta-individuais"
              titulo="Concessões e negações individuais"
              descricao="Ajustes feitos só para esta conta, além das funções."
            />
            <Tabela<PermissaoIndividual, 'modulo' | 'acao' | 'tipo' | 'motivo'>
              legenda="Concessões e negações individuais"
              colunas={[
                { chave: 'modulo', titulo: 'Módulo', cabecalhoLinha: true, render: (p) => MODULOS[p.modulo]?.nome ?? p.modulo },
                { chave: 'acao', titulo: 'Ação', render: (p) => NOME_ACAO[p.acao] },
                { chave: 'tipo', titulo: 'Efeito', render: (p) => TIPO_INDIVIDUAL[p.tipo] },
                { chave: 'motivo', titulo: 'Motivo', render: (p) => p.motivo || 'Sem motivo registrado' },
              ]}
              itens={individuais}
              chaveItem={(p) => `${p.modulo}:${p.acao}:${p.tipo}`}
              vazio="Nenhum ajuste individual."
            />
          </section>
        )}
      </div>
    </>
  );
}
