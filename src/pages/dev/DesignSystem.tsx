/**
 * Catálogo interno do Design System. Existe somente em desenvolvimento (rota registrada
 * apenas quando import.meta.env.DEV). Não é tela do produto.
 */
import { useState, type ReactNode } from 'react';
import { Bell, Download, Heart, Plus, Search } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Abas } from '@/components/ui/Abas';
import { Avatar } from '@/components/ui/Avatar';
import { Botao, BotaoIcone } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Card } from '@/components/ui/Card';
import { Carregando, EsqueletoLista } from '@/components/ui/Carregando';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Dica } from '@/components/ui/Dica';
import { CaixaSelecao, GrupoOpcoes, Interruptor } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { ItemNotificacao } from '@/components/ui/ItemNotificacao';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus, type TomStatus } from '@/components/ui/SeloStatus';
import { Dialogo, DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela, type ColunaTabela } from '@/components/ui/Tabela';
import { TrilhaNavegacao } from '@/components/ui/TrilhaNavegacao';
import { useAvisos } from '@/components/feedback/Avisos';
import { useConexao } from '@/contexts/ConexaoContext';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { useAmbienteVisual, type AmbienteVisual } from '@/hooks/useAmbienteVisual';
import { notificacoes } from '@/mocks/dados';
import type { TamanhoTexto } from '@/types';
import { formatarMoeda } from '@/utils/formatacao';

const CORES = [
  ['fundo', 'bg-fundo'], ['fundo-secundario', 'bg-fundo-secundario'], ['superficie', 'bg-superficie'], ['card', 'bg-card'],
  ['card-selecionado', 'bg-card-selecionado'], ['superficie-clara', 'bg-superficie-clara'], ['destaque', 'bg-destaque'], ['primaria', 'bg-primaria'],
  ['link', 'bg-link'], ['borda', 'bg-borda'], ['foco', 'bg-foco'], ['sucesso', 'bg-sucesso'], ['atencao', 'bg-atencao'], ['erro', 'bg-erro'],
  ['informacao', 'bg-informacao'], ['menu', 'bg-menu'],
] as const;
const CORES_GRAFICO = ['bg-grafico-1', 'bg-grafico-2', 'bg-grafico-3', 'bg-grafico-4', 'bg-grafico-5', 'bg-grafico-6'] as const;

const TIPOGRAFIA = [
  ['saudacao', 'font-titulo text-saudacao font-semibold', 'Bom dia, Maria.'],
  ['titulo-tela', 'font-titulo text-titulo-tela font-semibold', 'Meu Diário'],
  ['titulo-secao', 'font-titulo text-titulo-secao font-semibold', 'Para você hoje'],
  ['titulo-destaque', 'font-titulo text-titulo-destaque font-semibold', 'A coragem de recomeçar'],
  ['titulo-item', 'text-titulo-item font-semibold', 'Ouvir áudio de hoje'],
  ['sobretitulo', 'sobretitulo text-sobretitulo', 'Sua pausa diária'],
  ['corpo', 'text-corpo', 'Texto de corpo para leitura confortável.'],
  ['leitura', 'font-titulo text-leitura', 'Texto longo de leitura, em serifa.'],
  ['apoio', 'text-apoio text-texto-secundario', 'Informação de apoio.'],
  ['legenda', 'text-legenda text-texto-secundario', 'Legenda curta'],
  ['numero-destaque', 'text-numero-destaque font-semibold numeros-tabulares', '1.284'],
] as const;

interface Linha { id: string; nome: string; valor: number; tom: TomStatus }
const LINHAS: Linha[] = [
  { id: '1', nome: 'Exemplo A', valor: 12000, tom: 'sucesso' },
  { id: '2', nome: 'Exemplo B', valor: 30000, tom: 'atencao' },
  { id: '3', nome: 'Exemplo C', valor: -4500, tom: 'erro' },
];
const COLUNAS: ColunaTabela<Linha>[] = [
  { chave: 'nome', titulo: 'Nome', cabecalhoLinha: true, render: (l) => l.nome },
  { chave: 'situacao', titulo: 'Situação', render: (l) => <SeloStatus tom={l.tom} tamanho="admin">{l.tom}</SeloStatus> },
  { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (l) => <span className="numeros-tabulares">{formatarMoeda(l.valor)}</span> },
];

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-divisor py-8">
      <CabecalhoSecao titulo={titulo} />
      {children}
    </section>
  );
}

export function DesignSystem() {
  const [ambiente, setAmbiente] = useState<AmbienteVisual>('assinante');
  useAmbienteVisual(ambiente);
  const { preferencias, atualizar } = usePreferencias();
  const { simulandoOffline, simularOffline } = useConexao();
  const { mostrar } = useAvisos();
  const [modal, setModal] = useState(false);
  const [gaveta, setGaveta] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [opcao, setOpcao] = useState('a');
  const [interruptor, setInterruptor] = useState(true);
  const [pagina, setPagina] = useState(1);
  const [carregandoBotao, setCarregandoBotao] = useState(false);
  const tamanho = ambiente === 'assinante' ? 'app' : 'admin';
  const primeiraNotificacao = notificacoes[0];

  return (
    <div className="min-h-dvh bg-fundo text-texto">
      <main id="conteudo" className="mx-auto max-w-painel px-5 py-10 tablet:px-8">
        <CabecalhoPagina sobretitulo="Uso interno" titulo="Design System 365" descricao="Catálogo dos tokens e componentes da fundação. Disponível só em desenvolvimento." />

        <Card className="mb-4 flex flex-col gap-6">
          <GrupoOpcoes
            legenda="Ambiente visual"
            nome="ambiente"
            valor={ambiente}
            aoMudar={(v) => setAmbiente(v as AmbienteVisual)}
            opcoes={[
              { valor: 'assinante', texto: 'Assinante' },
              { valor: 'admin', texto: 'Administração 365' },
              { valor: 'master', texto: 'ADM Master' },
            ]}
            tamanho={tamanho}
          />
          <GrupoOpcoes
            legenda="Tamanho do texto"
            nome="texto"
            valor={preferencias.tamanhoTexto}
            aoMudar={(v) => atualizar({ tamanhoTexto: v as TamanhoTexto })}
            opcoes={[
              { valor: 'normal', texto: 'Normal' },
              { valor: 'grande', texto: 'Grande' },
              { valor: 'extra', texto: 'Extra grande' },
            ]}
            tamanho={tamanho}
          />
          <Interruptor rotulo="Contraste ampliado (só no ambiente do assinante)" ligado={preferencias.contrasteAmpliado} aoMudar={(v) => atualizar({ contrasteAmpliado: v })} tamanho={tamanho} />
          <Interruptor rotulo="Reduzir animações" ligado={preferencias.reduzirAnimacoes} aoMudar={(v) => atualizar({ reduzirAnimacoes: v })} tamanho={tamanho} />
          <Interruptor rotulo="Simular sem conexão" ligado={simulandoOffline} aoMudar={simularOffline} tamanho={tamanho} />
        </Card>

        <Bloco titulo="Cores semânticas">
          <ul className="grid grid-cols-2 gap-3 tablet:grid-cols-4 desktop:grid-cols-8">
            {CORES.map(([nome, classe]) => (
              <li key={nome} className="flex flex-col gap-2">
                <span aria-hidden className={`h-14 rounded-medio border border-borda ${classe}`} />
                <span className="text-legenda">{nome}</span>
              </li>
            ))}
          </ul>
          <p className="text-apoio text-texto-secundario">Paleta de gráficos</p>
          <div className="flex gap-2">
            {CORES_GRAFICO.map((c) => (
              <span key={c} aria-hidden className={`h-10 flex-1 rounded-pequeno ${c}`} />
            ))}
          </div>
        </Bloco>

        <Bloco titulo="Tipografia">
          <dl className="flex flex-col gap-4">
            {TIPOGRAFIA.map(([nome, classe, exemplo]) => (
              <div key={nome} className="flex flex-col gap-1 tablet:flex-row tablet:items-baseline tablet:gap-6">
                <dt className="w-40 shrink-0 text-legenda text-texto-secundario">{nome}</dt>
                <dd className={classe}>{exemplo}</dd>
              </div>
            ))}
          </dl>
        </Bloco>

        <Bloco titulo="Botões">
          <div className="flex flex-wrap items-center gap-3">
            <Botao tamanho={tamanho}>Primário</Botao>
            <Botao tamanho={tamanho} variante="secundario" icone={Plus}>
              Secundário
            </Botao>
            <Botao tamanho={tamanho} variante="terciario">
              Terciário
            </Botao>
            <Botao tamanho={tamanho} variante="critico">
              Excluir
            </Botao>
            <Botao tamanho={tamanho} disabled>
              Indisponível
            </Botao>
            <Botao
              tamanho={tamanho}
              carregando={carregandoBotao}
              textoCarregando="Salvando..."
              onClick={() => {
                setCarregandoBotao(true);
                window.setTimeout(() => setCarregandoBotao(false), 1500);
              }}
            >
              Salvar
            </Botao>
            <Dica texto="Baixar para ouvir sem internet">
              <BotaoIcone icone={Download} rotulo="Baixar" tamanho={tamanho} />
            </Dica>
          </div>
        </Bloco>

        <Bloco titulo="Campos e escolhas">
          <div className="grid gap-6 tablet:grid-cols-2">
            <Campo tamanho={tamanho} rotulo="Nome completo" ajuda="Como aparece no seu perfil." />
            <Campo tamanho={tamanho} rotulo="E-mail" type="email" erro="Informe um e-mail válido, como nome@exemplo.com." defaultValue="maria@" />
            <Seletor tamanho={tamanho} rotulo="Plano" opcaoVazia="Escolha um plano" opcoes={[{ valor: 'mensal', texto: 'Mensal' }, { valor: 'anual', texto: 'Anual' }]} />
            <CampoBusca tamanho={tamanho} rotulo="Buscar" aoBuscar={(t) => t && mostrar({ tom: 'informacao', mensagem: `Busca por "${t}"` })} />
            <AreaTexto tamanho={tamanho} rotulo="Escreva aqui" className="tablet:col-span-2" />
            <CaixaSelecao tamanho={tamanho} rotulo="Li e aceito os termos" />
            <Interruptor tamanho={tamanho} rotulo="Lembretes diários" ligado={interruptor} aoMudar={setInterruptor} />
            <GrupoOpcoes tamanho={tamanho} legenda="Escolha uma opção" nome="exemplo" valor={opcao} aoMudar={setOpcao} variante="cartao" opcoes={[{ valor: 'a', texto: 'Opção A', descricao: 'Descrição curta' }, { valor: 'b', texto: 'Opção B' }]} />
          </div>
          <div className="flex items-center gap-2 text-apoio text-texto-secundario">
            <Search aria-hidden size={18} /> Rótulos ficam sempre acima do campo.
          </div>
        </Bloco>

        <Bloco titulo="Status, alertas e avisos">
          <div className="flex flex-wrap gap-2">
            <SeloStatus tom="sucesso">Ativa</SeloStatus>
            <SeloStatus tom="atencao">Pagamento em atraso</SeloStatus>
            <SeloStatus tom="erro">Expirada</SeloStatus>
            <SeloStatus tom="informacao">Aguardando pagamento</SeloStatus>
            <SeloStatus tom="neutro">Cancelada</SeloStatus>
          </div>
          <Alerta tom="informacao" titulo="Informação">Mensagem de apoio.</Alerta>
          <Alerta tom="sucesso" titulo="Tudo certo">Suas alterações foram salvas.</Alerta>
          <Alerta tom="atencao" titulo="Atenção">Sua assinatura vence em 5 dias.</Alerta>
          <Alerta tom="erro" titulo="Não foi possível salvar">Verifique sua conexão e tente de novo.</Alerta>
          <div className="flex flex-wrap gap-3">
            <Botao variante="secundario" tamanho={tamanho} onClick={() => mostrar({ tom: 'sucesso', mensagem: 'Registro salvo.' })}>
              Mostrar aviso de sucesso
            </Botao>
            <Botao variante="secundario" tamanho={tamanho} onClick={() => mostrar({ tom: 'erro', mensagem: 'Não foi possível salvar.', acao: { texto: 'Tentar de novo', executar: () => mostrar({ tom: 'informacao', mensagem: 'Tentando de novo.' }) } })}>
              Mostrar aviso de erro
            </Botao>
          </div>
        </Bloco>

        <Bloco titulo="Diálogos">
          <div className="flex flex-wrap gap-3">
            <Botao variante="secundario" tamanho={tamanho} onClick={() => setModal(true)}>Abrir diálogo</Botao>
            <Botao variante="secundario" tamanho={tamanho} onClick={() => setGaveta(true)}>Abrir gaveta</Botao>
            <Botao variante="critico" tamanho={tamanho} onClick={() => setConfirmar(true)}>Confirmação crítica</Botao>
          </div>
          <Dialogo aberto={modal} aoFechar={() => setModal(false)} titulo="Diálogo de exemplo" descricao="O foco volta ao botão que abriu." tamanho={tamanho} acoes={<Botao tamanho={tamanho} onClick={() => setModal(false)}>Entendi</Botao>}>
            <p>Conteúdo do diálogo.</p>
          </Dialogo>
          <Dialogo aberto={gaveta} aoFechar={() => setGaveta(false)} titulo="Gaveta de exemplo" variante="gaveta" tamanho={tamanho}>
            <p>Conteúdo lateral.</p>
          </Dialogo>
          <DialogoConfirmacao aberto={confirmar} aoFechar={() => setConfirmar(false)} aoConfirmar={() => { setConfirmar(false); mostrar({ tom: 'sucesso', mensagem: 'Ação confirmada.' }); }} titulo="Excluir este registro?" mensagem="Esta ação não pode ser desfeita." textoConfirmar="Excluir" textoCancelar="Manter registro" critico tamanho={tamanho} />
        </Bloco>

        <Bloco titulo="Cards, avatar e progresso">
          <div className="grid gap-4 tablet:grid-cols-3">
            <Card>
              <p className="sobretitulo text-sobretitulo text-destaque">Card padrão</p>
              <p className="mt-2 text-titulo-item font-semibold">Conteúdo do card</p>
            </Card>
            <Card variante="claro">
              <p className="font-semibold">Card claro</p>
            </Card>
            <Card variante="plano">
              <p className="font-semibold">Card plano</p>
            </Card>
          </div>
          <div className="flex items-center gap-4">
            <Avatar nome="Maria Aparecida Souza" tamanho={40} />
            <Avatar nome="Maria Aparecida Souza" />
            <Avatar nome="Maria Aparecida Souza" tamanho={96} />
          </div>
          <IndicadorProgresso rotulo="Travessia" atual={3} total={7} textoValor="Dia 3 de 7" />
          <IndicadorProgresso rotulo="Etapas do cadastro" atual={2} total={4} variante="etapas" />
        </Bloco>

        <Bloco titulo="Navegação">
          <TrilhaNavegacao itens={[{ titulo: 'Painel', para: '/dev/design-system' }, { titulo: 'Assinantes', para: '/dev/design-system' }, { titulo: 'Ficha' }]} />
          <Abas
            rotulo="Abas de exemplo"
            variante={tamanho}
            abas={[
              { id: 'dados', titulo: 'Dados', conteudo: <p>Primeira aba. Use as setas para trocar.</p> },
              { id: 'assinatura', titulo: 'Assinatura', conteudo: <p>Segunda aba.</p> },
              { id: 'historico', titulo: 'Histórico', conteudo: <p>Terceira aba.</p> },
            ]}
          />
          <Paginacao pagina={pagina} tamanho={10} total={47} aoMudar={setPagina} variante={tamanho} />
        </Bloco>

        <Bloco titulo="Dados">
          <div className="grid gap-4 tablet:grid-cols-3">
            <CartaoMetrica titulo="Assinaturas ativas" valor={1284} periodo="Exemplo" />
            <CartaoMetrica titulo="Receita" valor={1234567} formatar={formatarMoeda} periodo="Exemplo" />
            <CartaoMetrica titulo="Carregando" valor={null} periodo="Exemplo" carregando />
          </div>
          <Tabela legenda="Tabela de exemplo" colunas={COLUNAS} itens={LINHAS} chaveItem={(l) => l.id} vazio={<EstadoVazio titulo="Nada por aqui" />} />
        </Bloco>

        <Bloco titulo="Estados">
          <div className="grid gap-4 tablet:grid-cols-2">
            <Card><EstadoVazio icone={Heart} titulo="Nenhum favorito ainda" descricao="Toque no coração para guardar um conteúdo." /></Card>
            <Card><EstadoErro aoTentarNovamente={() => mostrar({ tom: 'informacao', mensagem: 'Tentando de novo.' })} /></Card>
            <Card><Carregando /></Card>
            <Card><EsqueletoLista /></Card>
          </div>
          {primeiraNotificacao && (
            <ul className="flex flex-col">
              <li>
                <ItemNotificacao notificacao={primeiraNotificacao} aoAbrir={() => mostrar({ tom: 'informacao', mensagem: 'Notificação aberta.' })} />
              </li>
            </ul>
          )}
          <p className="flex items-center gap-2 text-apoio text-texto-secundario">
            <Bell aria-hidden size={18} /> Ícone sempre acompanhado de texto.
          </p>
        </Bloco>
      </main>
    </div>
  );
}
