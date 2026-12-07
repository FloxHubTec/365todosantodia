import { useState } from 'react';
import { CalendarCheck, Camera, ChevronRight, CircleHelp, LogOut, PlayCircle, Smartphone, Type, type LucideIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Esqueleto } from '@/components/ui/Carregando';
import { EstadoErro } from '@/components/ui/Estados';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useSessao } from '@/contexts/SessaoContext';
import { IdentificacaoAssinante } from '@/features/assinantes/IdentificacaoAssinante';
import { AreaAdministrativa, IdentificacaoInstitucional } from '@/features/perfil/AcessoInstitucional';
import { useConsulta } from '@/hooks/useConsulta';
import { obterAssinante } from '@/services/assinantes';

const OPCOES: Array<{ para: string; titulo: string; descricao: string; icone: LucideIcon }> = [
  { para: '/app/perfil/assinatura', titulo: 'Minha assinatura', descricao: 'Plano, situação e validade', icone: CalendarCheck },
  { para: '/app/perfil/foto', titulo: 'Minha foto', descricao: 'Adicionar, trocar ou remover', icone: Camera },
  { para: '/app/perfil/visualizacao', titulo: 'Ajustar visualização', descricao: 'Tamanho do texto, contraste e animações', icone: Type },
  { para: '/instalar', titulo: 'Instalar no celular', descricao: 'Ícone do 365 na tela do aparelho', icone: Smartphone },
  { para: '/tutorial', titulo: 'Rever a apresentação', descricao: 'Conheça de novo cada parte do aplicativo', icone: PlayCircle },
  { para: '/app/ajuda', titulo: 'Ajuda com o aplicativo', descricao: 'Dúvidas sobre como usar o 365', icone: CircleHelp },
];

/**
 * A60 (visualização da fundação). Opções do PROMPT 04; perfil completo no PROMPT 08.
 * Contas administrativas sem assinatura veem a identificação institucional e a Área administrativa.
 */
export function Perfil() {
  const { sessao, sair } = useSessao();
  const navegar = useNavigate();
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const assinanteId = sessao?.assinante?.id ?? '';
  const resumo = useConsulta(async () => (assinanteId ? obterAssinante(assinanteId) : null), [assinanteId]);
  const opcoes = assinanteId ? OPCOES : OPCOES.filter((o) => o.para !== '/app/perfil/assinatura');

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

      <nav aria-label="Opções do perfil" className="mt-8">
        <ul className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
          {opcoes.map(({ para, titulo, descricao, icone: Icone }) => (
            <li key={para}>
              <Link to={para} className="flex min-h-16 items-center gap-4 px-5 py-3 foco-visivel rounded-grande hover:bg-card-selecionado">
                <Icone aria-hidden size={24} strokeWidth={1.75} className="shrink-0 text-destaque" />
                <span className="flex flex-1 flex-col">
                  <span className="text-titulo-item font-semibold">{titulo}</span>
                  <span className="text-apoio text-texto-secundario">{descricao}</span>
                </span>
                <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <AreaAdministrativa />

      <div className="mt-10">
        <Botao variante="secundario" icone={LogOut} larguraTotal onClick={() => setConfirmarSaida(true)}>
          Sair
        </Botao>
      </div>

      <DialogoConfirmacao
        aberto={confirmarSaida}
        aoFechar={() => setConfirmarSaida(false)}
        aoConfirmar={() => void encerrar()}
        titulo="Sair do aplicativo?"
        mensagem="Você pode entrar de novo quando quiser."
        textoConfirmar="Sair"
        textoCancelar="Continuar no aplicativo"
      />
    </>
  );
}
