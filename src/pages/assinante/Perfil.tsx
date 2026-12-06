import { useState } from 'react';
import { ChevronRight, LogOut, Type } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Esqueleto } from '@/components/ui/Carregando';
import { EstadoErro } from '@/components/ui/Estados';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useSessao } from '@/contexts/SessaoContext';
import { IdentificacaoAssinante } from '@/features/assinantes/IdentificacaoAssinante';
import { useConsulta } from '@/hooks/useConsulta';
import { obterAssinante } from '@/services/assinantes';

/** A60 (visualização da fundação). Perfil completo no PROMPT 08. */
export function Perfil() {
  const { sessao, sair } = useSessao();
  const navegar = useNavigate();
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const assinanteId = sessao?.assinante?.id ?? '';
  const resumo = useConsulta(() => obterAssinante(assinanteId), [assinanteId]);

  const encerrar = async () => {
    await sair();
    void navegar('/', { replace: true });
  };

  return (
    <>
      <CabecalhoPagina titulo="Meu Perfil" />
      {resumo.situacao === 'erro' || (resumo.situacao === 'sucesso' && !resumo.dados) ? (
        <EstadoErro titulo="Não foi possível carregar seus dados" aoTentarNovamente={resumo.recarregar} />
      ) : resumo.dados ? (
        <IdentificacaoAssinante resumo={resumo.dados} />
      ) : (
        <Esqueleto className="h-72 w-full" />
      )}

      <nav aria-label="Opções do perfil" className="mt-8">
        <ul className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
          <li>
            <Link to="/app/perfil/visualizacao" className="flex min-h-16 items-center gap-4 px-5 py-3 foco-visivel rounded-grande hover:bg-card-selecionado">
              <Type aria-hidden size={24} strokeWidth={1.75} className="shrink-0 text-destaque" />
              <span className="flex flex-1 flex-col">
                <span className="text-titulo-item font-semibold">Ajustar visualização</span>
                <span className="text-apoio text-texto-secundario">Tamanho do texto, contraste e animações</span>
              </span>
              <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
            </Link>
          </li>
        </ul>
      </nav>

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
