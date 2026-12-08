/**
 * B15P · Pré-visualização (PROMPT 10, seção 21). Abre a tela real do aplicativo num quadro,
 * em tamanho de celular ou de computador, com o plano e o tamanho de texto escolhidos. Itens
 * ainda não publicados aparecem e nada do que se faz no quadro é registrado.
 */
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { CaixaSelecao, GrupoOpcoes } from '@/components/ui/Escolhas';
import { useConsulta } from '@/hooks/useConsulta';
import { listarPlanos } from '@/services/comercial';
import { caminhoDePreviaValido, enderecoDoQuadro } from '@/services/previa';
import { AREAS_APP, ORDEM_AREAS } from '@/utils/editorial';

type Aparelho = 'celular' | 'computador';

export function PreviaAdmin() {
  const [parametros, setParametros] = useSearchParams();
  const planos = useConsulta(listarPlanos, []);
  const pedido = parametros.get('caminho');
  const invalido = pedido !== null && !caminhoDePreviaValido(pedido);
  const caminho = caminhoDePreviaValido(pedido) ? pedido : AREAS_APP.hoje.previa;
  const aparelho: Aparelho = parametros.get('aparelho') === 'computador' ? 'computador' : 'celular';
  const planoId = parametros.get('plano') || null;
  const textoAmpliado = parametros.get('texto') === 'ampliado';
  const endereco = enderecoDoQuadro(caminho, { planoId, textoAmpliado });
  const opcoesTela = useMemo(() => {
    const lista = ORDEM_AREAS.map((a) => ({ valor: AREAS_APP[a].previa, texto: AREAS_APP[a].nome }));
    return lista.some((o) => o.valor === caminho) ? lista : [{ valor: caminho, texto: 'Item escolhido' }, ...lista];
  }, [caminho]);
  const definir = (k: string, v: string) => {
    const p = new URLSearchParams(parametros);
    if (v) p.set(k, v);
    else p.delete(k);
    setParametros(p, { replace: true });
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Pré-visualização" descricao="A tela real do aplicativo, como o assinante verá. Itens ainda não publicados aparecem; nada do que você fizer aqui é registrado." />
      {invalido && (
        <Alerta tom="atencao" titulo="Endereço fora do aplicativo" className="mb-4">
          A pré-visualização abre só telas do aplicativo do assinante. Mostrando a tela Hoje.
        </Alerta>
      )}
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
          <Seletor tamanho="admin" rotulo="Tela" value={caminho} onChange={(e) => definir('caminho', e.target.value)} opcoes={opcoesTela} />
          <Seletor
            tamanho="admin"
            rotulo="Ver como assinante do plano"
            value={planoId ?? ''}
            onChange={(e) => definir('plano', e.target.value)}
            opcaoVazia="Todos os conteúdos (equipe)"
            opcoes={(planos.dados ?? []).map((p) => ({ valor: p.id, texto: p.ativo ? p.nome : `${p.nome} (inativo)` }))}
            ajuda={planos.situacao === 'erro' ? 'Não foi possível carregar os planos.' : 'Conteúdos fora do plano aparecem bloqueados, como para o assinante.'}
          />
          <GrupoOpcoes
            tamanho="admin"
            legenda="Aparelho"
            nome="aparelho"
            valor={aparelho}
            aoMudar={(v) => definir('aparelho', v === 'computador' ? 'computador' : '')}
            opcoes={[
              { valor: 'celular', texto: 'Celular' },
              { valor: 'computador', texto: 'Computador' },
            ]}
          />
          <CaixaSelecao tamanho="admin" rotulo="Texto ampliado" descricao="Como para quem aumenta a letra." checked={textoAmpliado} onChange={(e) => definir('texto', e.target.checked ? 'ampliado' : '')} />
        </div>
        <div className="rounded-grande border border-borda bg-fundo-secundario p-3">
          <iframe key={endereco} src={endereco} title={`Pré-visualização de ${opcoesTela.find((o) => o.valor === caminho)?.texto ?? 'tela do aplicativo'} em ${aparelho}`} className={`mx-auto block h-svh rounded-medio border border-borda bg-fundo ${aparelho === 'celular' ? 'w-full max-w-sm' : 'w-full'}`} />
        </div>
      </div>
    </>
  );
}
