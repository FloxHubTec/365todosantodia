import { useState } from 'react';
import {
  Bell,
  Camera,
  CalendarCheck,
  CircleHelp,
  Download,
  Footprints,
  Heart,
  History,
  LayoutList,
  LogOut,
  Pencil,
  PlayCircle,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Type,
  WalletCards,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Esqueleto } from '@/components/ui/Carregando';
import { EstadoErro } from '@/components/ui/Estados';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useSessao } from '@/contexts/SessaoContext';
import { IdentificacaoAssinante } from '@/features/assinantes/IdentificacaoAssinante';
import { AreaAdministrativa, IdentificacaoInstitucional } from '@/features/perfil/AcessoInstitucional';
import { ListaAtalhos, type Atalho } from '@/features/perfil/Blocos';
import { useConsulta } from '@/hooks/useConsulta';
import type { CondicaoAcesso } from '@/services/acessoAssinatura';
import { obterAssinante } from '@/services/assinantes';

const CAMINHADA: Atalho[] = [
  { para: '/app/perfil/jornada', titulo: 'Minha Jornada 365', descricao: 'Sua participação desde que chegou', icone: Footprints },
  { para: '/app/perfil/progresso', titulo: 'Meu progresso', descricao: 'O que está em andamento e o que você concluiu', icone: TrendingUp },
  { para: '/app/perfil/historico', titulo: 'Meu histórico', descricao: 'O que você ouviu, leu e praticou', icone: History },
];

const CONTEUDOS: Atalho[] = [
  { para: '/app/perfil/favoritos', titulo: 'Meus favoritos', descricao: 'Tudo o que você salvou, num só lugar', icone: Heart },
  { para: '/app/perfil/downloads', titulo: 'Meus downloads', descricao: 'Conteúdos guardados neste aparelho', icone: Download },
  { para: '/app/perfil/progresso#continuar', titulo: 'Continuar de onde parei', descricao: 'Retome áudios, aulas e jornadas', icone: PlayCircle },
];

const CONTA: Atalho[] = [
  { para: '/app/perfil/editar', titulo: 'Editar meus dados', descricao: 'Nome, e-mail e celular', icone: Pencil },
  { para: '/app/perfil/foto', titulo: 'Minha foto', descricao: 'Adicionar, trocar ou remover', icone: Camera },
  { para: '/app/perfil/notificacoes', titulo: 'Preferências de notificações', descricao: 'O que você quer receber e por onde', icone: Bell },
  { para: '/app/perfil/visualizacao', titulo: 'Ajustar visualização', descricao: 'Tamanho do texto, contraste e animações', icone: Type },
  { para: '/app/perfil/seguranca', titulo: 'Segurança e privacidade', descricao: 'Senha, seus dados e exclusão da conta', icone: ShieldCheck },
  { para: '/app/ajuda', titulo: 'Ajuda com o aplicativo', descricao: 'Dúvidas sobre como usar o 365', icone: CircleHelp },
  { para: '/instalar', titulo: 'Instalar no celular', descricao: 'Ícone do 365 na tela do aparelho', icone: Smartphone },
  { para: '/tutorial', titulo: 'Rever a apresentação', descricao: 'Conheça de novo cada parte do aplicativo', icone: PlayCircle },
];

/** Atalhos da assinatura conforme a situação: nunca todas as ações ao mesmo tempo (seção 15). */
function atalhosAssinatura(condicao: CondicaoAcesso | null): Atalho[] {
  const atual: Atalho = { para: '/app/perfil/assinatura', titulo: 'Minha assinatura', descricao: 'Plano, situação, validade e gerenciamento', icone: CalendarCheck };
  const planos: Atalho = { para: '/app/planos', titulo: 'Planos disponíveis', descricao: 'Compare valores, duração e benefícios', icone: LayoutList };
  const pagamentos: Atalho = { para: '/app/perfil/pagamentos', titulo: 'Meus pagamentos', descricao: 'Histórico e situação de cada pagamento', icone: WalletCards };
  const comprovantes: Atalho = { para: '/app/perfil/pagamentos?situacao=confirmado', titulo: 'Meus comprovantes', descricao: 'Pagamentos confirmados', icone: Receipt };
  const lista = [atual];
  if (condicao && ['ativa', 'proxima_do_vencimento', 'em_atraso', 'cancelada_com_acesso'].includes(condicao))
    lista.push({ para: '/app/planos?acao=renovar', titulo: 'Renovar assinatura', descricao: 'Escolha o plano e a forma de pagamento', icone: RefreshCw });
  if (condicao && ['expirada', 'cancelada'].includes(condicao)) lista.push({ para: '/app/planos', titulo: 'Reativar minha assinatura', descricao: 'Seu número e seus registros continuam os mesmos', icone: RefreshCw });
  else lista.push(planos);
  return [...lista, pagamentos, comprovantes];
}

/** A60 Meu Perfil (PROMPT 08): identificação, caminhada, conteúdos, assinatura e conta. */
export function Perfil() {
  const { sessao, sair, acesso, suporte } = useSessao();
  const navegar = useNavigate();
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const assinanteId = sessao?.assinante?.id ?? '';
  const resumo = useConsulta(async () => (assinanteId ? obterAssinante(assinanteId) : null), [assinanteId]);

  const encerrar = async () => {
    await sair();
    void navegar('/', { replace: true });
  };

  return (
    <>
      <CabecalhoPagina titulo="Meu Perfil" />
      {sessao && !sessao.assinante ? (
        <IdentificacaoInstitucional />
      ) : resumo.situacao === 'erro' || (resumo.situacao === 'sucesso' && !resumo.dados) ? (
        <EstadoErro titulo="Não foi possível carregar seus dados" aoTentarNovamente={resumo.recarregar} />
      ) : resumo.dados ? (
        <IdentificacaoAssinante resumo={resumo.dados} />
      ) : (
        <Esqueleto className="h-72 w-full" />
      )}
      <div className="mt-4">
        <BotaoLink to="/app/perfil/editar" variante="secundario" icone={Pencil} larguraTotal>
          Editar meus dados
        </BotaoLink>
      </div>

      <Grupo id="grupo-caminhada" titulo="Minha caminhada" itens={CAMINHADA} />
      <Grupo id="grupo-conteudos" titulo="Meus conteúdos" itens={CONTEUDOS} />
      {assinanteId && <Grupo id="grupo-assinatura" titulo="Minha assinatura" itens={atalhosAssinatura(acesso?.condicao ?? null)} />}
      <Grupo id="grupo-conta" titulo="Minha conta" itens={CONTA} />

      <AreaAdministrativa />

      {/* Na sessão de suporte do ADM Master não existe saída da conta atendida. */}
      {!suporte && (
        <div className="mt-10">
          <Botao variante="secundario" icone={LogOut} larguraTotal onClick={() => setConfirmarSaida(true)}>
            Sair da conta
          </Botao>
        </div>
      )}

      <DialogoConfirmacao
        aberto={confirmarSaida}
        aoFechar={() => setConfirmarSaida(false)}
        aoConfirmar={() => void encerrar()}
        titulo="Sair do aplicativo?"
        mensagem="Você pode entrar de novo quando quiser. Os downloads e registros guardados neste aparelho continuam aqui."
        textoConfirmar="Sair"
        textoCancelar="Continuar no aplicativo"
      />
    </>
  );
}

function Grupo({ id, titulo, itens }: { id: string; titulo: string; itens: Atalho[] }) {
  return (
    <section aria-labelledby={id} className="mt-8">
      <CabecalhoSecao id={id} titulo={titulo} />
      <ListaAtalhos itens={itens} />
    </section>
  );
}

