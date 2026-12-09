import { ChevronRight, CircleCheck, Download, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoVazio } from '@/components/ui/Estados';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { destinoConteudo } from '@/features/conteudos/destino';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos } from '@/services/conteudos';
import { listarDownloads } from '@/services/downloads';

const FUNCIONA: Array<[string, string]> = [
  ['Meu Diário', '/app/diario'],
  ['Meu Planner', '/app/planner'],
  ['Registro de humor, na tela Hoje', '/app/hoje'],
  ['Meus downloads', '/app/perfil/downloads'],
  ['Meu Perfil e ajustes de visualização', '/app/perfil'],
];

const PRECISA = [
  'Entrar pela primeira vez neste aparelho, criar conta ou recuperar a senha',
  'Assinar, pagar ou renovar',
  'Baixar conteúdos novos e receber novidades',
  'Ouvir, assistir ou ler o que não foi baixado',
  'Enviar pedidos de ajuda e mensagens à equipe',
];

/**
 * A79 · Sem internet (PROMPT 15, seções 8, 20 e 21). Explica o que funciona sem conexão e mostra
 * o que já está guardado neste aparelho. Anotações ficam salvas aqui e não são enviadas a nenhum
 * servidor nesta fase.
 */
export function SemInternet() {
  const { estado } = useConexao();
  const { titularId } = useSessao();
  const baixados = useConsulta(async () => {
    if (!titularId) return [];
    const ids = (await listarDownloads(titularId)).filter((d) => d.situacao === 'concluido').map((d) => d.conteudoId);
    return ids.length ? listarConteudos({ ids }) : [];
  }, [titularId]);
  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/hoje" />} icone={WifiOff} titulo="Sem internet" descricao="O que continua funcionando neste aparelho quando a conexão cai." />
      <div className="flex flex-col gap-8">
        {estado === 'online' ? (
          <Alerta tom="sucesso" titulo="Você está conectado agora">
            Esta página continua útil para quando a internet faltar.
          </Alerta>
        ) : (
          <Alerta tom="atencao" titulo="Você está sem internet">
            Suas anotações são salvas neste aparelho. O que foi baixado continua disponível.
          </Alerta>
        )}
        <section aria-labelledby="sem-internet-funciona" className="flex flex-col gap-3">
          <CabecalhoSecao id="sem-internet-funciona" titulo="Funciona sem internet" />
          <ul className="flex flex-col gap-2">
            {FUNCIONA.map(([texto, para]) => (
              <li key={para}>
                <Link to={para} className="inline-flex items-center gap-2 rounded-medio font-semibold text-link foco-visivel toque-minimo">
                  <CircleCheck aria-hidden size={20} className="shrink-0 text-sucesso" />
                  {texto}
                  <ChevronRight aria-hidden size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="sem-internet-baixados" className="flex flex-col gap-3">
          <CabecalhoSecao id="sem-internet-baixados" titulo="Guardado neste aparelho" descricao="Conteúdos que você baixou para usar sem internet." />
          {!baixados.dados ? (
            <EsqueletoLista linhas={2} rotulo="Carregando seus downloads" />
          ) : baixados.dados.length === 0 ? (
            <EstadoVazio icone={Download} titulo="Nada baixado ainda" descricao="Com internet, use a opção Baixar nos conteúdos que quiser guardar." />
          ) : (
            <ul className="flex flex-col gap-2">
              {baixados.dados.map((c) => (
                <li key={c.id}>
                  <Link to={destinoConteudo(c)} className="inline-flex items-center gap-2 rounded-medio font-semibold text-link foco-visivel toque-minimo">
                    {c.titulo}
                    <ChevronRight aria-hidden size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="sem-internet-precisa" className="flex flex-col gap-3">
          <CabecalhoSecao id="sem-internet-precisa" titulo="Precisa de internet" />
          <ul className="flex list-disc flex-col gap-1 pl-6">
            {PRECISA.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="text-apoio text-texto-secundario">Para abrir o aplicativo sem internet, ele precisa ter sido aberto antes neste aparelho, com conexão, depois de instalado ou adicionado à tela inicial.</p>
        </section>
      </div>
    </>
  );
}
