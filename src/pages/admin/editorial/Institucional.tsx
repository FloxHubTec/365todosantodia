/**
 * B27I · Institucional (PROMPT 10, seção 15). Canais oficiais da "Ajuda com o aplicativo",
 * editáveis e lidos pelo aplicativo. Boas-vindas, apresentação, instalação, tópicos de ajuda,
 * termos e privacidade ficam preparados, com a pendência de cada um à vista: nenhum documento
 * jurídico fictício é tratado como definitivo.
 */
import { useState } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { TOPICOS_AJUDA } from '@/features/ajuda/topicos';
import { BotoesOrdem, HistoricoEditorial, LINK, mover, useBaseEditorial } from '@/features/editorial/comum';
import { usePermissao } from '@/hooks/usePermissao';
import { salvarCanais } from '@/services/editorial';
import type { BaseEditorial, CanalSuporte } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { enderecoCanalValido } from '@/utils/editorial';

const TIPOS: Array<{ valor: CanalSuporte['tipo']; texto: string; exemplo: string }> = [
  { valor: 'whatsapp', texto: 'WhatsApp', exemplo: 'https://wa.me/5581900000000' },
  { valor: 'email', texto: 'E-mail', exemplo: 'mailto:suporte@exemplo.com.br' },
  { valor: 'telefone', texto: 'Telefone', exemplo: 'tel:+558130000000' },
];

interface ItemInstitucional {
  id: string;
  nome: string;
  caminho: string;
  situacao: string;
  tom: 'atencao' | 'informacao' | 'erro';
  pendencia: string;
}

const ITENS: ItemInstitucional[] = [
  { id: 'boas-vindas', nome: 'Boas-vindas', caminho: '/boas-vindas', situacao: 'Texto fixo da marca', tom: 'informacao', pendencia: 'Frase-conceito e pilares da marca. Alteração só com autorização da responsável.' },
  { id: 'tutorial', nome: 'Apresentação do aplicativo', caminho: '/tutorial', situacao: 'Texto da versão demonstrativa', tom: 'informacao', pendencia: 'Edição das etapas pela equipe prevista com o servidor (PD-140).' },
  { id: 'instalar', nome: 'Instalar no celular', caminho: '/instalar', situacao: 'Texto da versão demonstrativa', tom: 'informacao', pendencia: 'Revisar as instruções com aparelhos reais antes do lançamento (PD-140).' },
  { id: 'ajuda', nome: `Tópicos de ajuda (${TOPICOS_AJUDA.length})`, caminho: '/ajuda', situacao: 'Texto da versão demonstrativa', tom: 'informacao', pendencia: 'Cadastro e ordem dos tópicos pela equipe previstos com o servidor (PD-140).' },
  { id: 'termos', nome: 'Termos de uso', caminho: '/termos', situacao: 'Aguardando texto jurídico', tom: 'atencao', pendencia: 'Só publicar o texto aprovado pela assessoria jurídica, com versão e data. Gestão das versões no ADM Master (PD-141).' },
  { id: 'privacidade', nome: 'Política de privacidade', caminho: '/privacidade', situacao: 'Aguardando texto jurídico', tom: 'atencao', pendencia: 'Só publicar o texto aprovado, com encarregado de dados definido, versão e data. Gestão das versões no ADM Master (PD-141).' },
];

export function Institucional() {
  const consulta = useBaseEditorial();
  const base = consulta.dados;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Institucional" descricao="Canais da Ajuda com o aplicativo e textos institucionais. Suporte técnico, que é diferente de Preciso de uma Pausa." />
      {consulta.situacao === 'erro' && !base ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex max-w-5xl flex-col gap-10">
          <Canais key={base.atualizacoes['canais:lista']?.em ?? 'semente'} base={base} aoMudar={consulta.recarregar} />
          <section aria-labelledby="textos" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="textos" titulo="Textos institucionais" descricao="Preparados para a gestão pela equipe. Enquanto isso, cada página mostra o texto da versão demonstrativa." />
            <Alerta tom="atencao" titulo="Documentos jurídicos">
              Termos de uso e política de privacidade só entram no ar com o texto aprovado. Nenhum texto de exemplo deve ser apresentado como definitivo.
            </Alerta>
            <Tabela<ItemInstitucional, string>
              legenda="Textos institucionais"
              itens={ITENS}
              chaveItem={(i) => i.id}
              vazio="Nenhum texto."
              colunas={[
                { chave: 'nome', titulo: 'Texto', cabecalhoLinha: true, render: (i) => i.nome },
                { chave: 'situacao', titulo: 'Situação', render: (i) => <SeloStatus tom={i.tom} tamanho="admin">{i.situacao}</SeloStatus> },
                { chave: 'pendencia', titulo: 'Próximo passo', render: (i) => i.pendencia },
                {
                  chave: 'ver',
                  titulo: 'Página',
                  render: (i) => (
                    <a href={i.caminho} target="_blank" rel="noreferrer" className={`${LINK} relative inline-flex items-center gap-1 toque-minimo`}>
                      <ExternalLink aria-hidden size={16} /> Abrir {i.nome.toLowerCase()}
                      <span className="sr-only"> (abre em nova aba)</span>
                    </a>
                  ),
                },
              ]}
            />
          </section>
        </div>
      )}
    </>
  );
}

function Canais({ base, aoMudar }: { base: BaseEditorial; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [lista, setLista] = useState<CanalSuporte[]>(base.canaisSuporte);
  const [salvando, setSalvando] = useState(false);
  const pode = permitido('institucional', 'editar');
  const mudar = (i: number, m: Partial<CanalSuporte>) => setLista(lista.map((c, k) => (k === i ? { ...c, ...m } : c)));
  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarCanais(operador, lista);
      mostrar({ tom: 'sucesso', mensagem: lista.length ? 'Canais salvos. A Ajuda com o aplicativo já mostra a nova lista.' : 'Canais retirados. A Ajuda informa que estão em definição.' });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    } finally {
      setSalvando(false);
    }
  };
  return (
    <section aria-labelledby="canais" className="flex flex-col gap-3">
      <CabecalhoSecao variante="admin" id="canais" titulo="Canais de suporte técnico" descricao="Aparecem em Ajuda com o aplicativo. Cadastre só canais oficiais aprovados; sem canal, a pessoa usa o pedido de ajuda dentro do aplicativo." />
      {lista.length === 0 && <p className="text-admin-corpo text-texto-secundario">Nenhum canal cadastrado.</p>}
      <fieldset className="flex flex-col gap-3" disabled={!pode}>
        <legend className="sr-only">Canais de suporte</legend>
        {lista.map((c, i) => {
          const tipo = TIPOS.find((t) => t.valor === c.tipo) ?? TIPOS[0];
          const invalido = c.endereco.trim() !== '' && !enderecoCanalValido(c.tipo, c.endereco.trim());
          return (
            <div key={i} className="flex flex-col gap-3 rounded-medio border border-borda p-3">
              <div className="grid gap-3 tablet:grid-cols-2">
                <Seletor tamanho="admin" rotulo={`Tipo do canal ${i + 1}`} value={c.tipo} onChange={(e) => mudar(i, { tipo: e.target.value as CanalSuporte['tipo'] })} opcoes={TIPOS.map((t) => ({ valor: t.valor, texto: t.texto }))} />
                <Campo tamanho="admin" rotulo="Nome exibido" value={c.rotulo} onChange={(e) => mudar(i, { rotulo: e.target.value })} maxLength={60} obrigatorio ajuda="Exemplo: WhatsApp do suporte" />
                <Campo tamanho="admin" rotulo="Endereço" value={c.endereco} onChange={(e) => mudar(i, { endereco: e.target.value })} maxLength={200} obrigatorio erro={invalido ? `Use o formato ${tipo?.exemplo}` : undefined} ajuda={`Formato: ${tipo?.exemplo}`} />
                <Campo tamanho="admin" rotulo="Horário de atendimento" value={c.horario ?? ''} onChange={(e) => mudar(i, { horario: e.target.value || undefined })} maxLength={80} ajuda="Opcional. Exemplo: segunda a sexta, das 9h às 17h" />
              </div>
              <div className="flex flex-wrap gap-2">
                <BotoesOrdem indice={i} total={lista.length} rotulo={c.rotulo || `canal ${i + 1}`} aoMover={(d) => setLista(mover(lista, i, d))} />
                <Botao type="button" tamanho="adminPequeno" variante="terciario" icone={Trash2} onClick={() => setLista(lista.filter((_, k) => k !== i))} aria-label={`Retirar canal ${c.rotulo || i + 1}`}>
                  Retirar
                </Botao>
              </div>
            </div>
          );
        })}
      </fieldset>
      {pode && (
        <div className="flex flex-wrap gap-2">
          <Botao tamanho="admin" variante="secundario" icone={Plus} onClick={() => setLista([...lista, { tipo: 'whatsapp', rotulo: '', endereco: '' }])}>
            Incluir canal
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Salvando">
            Salvar canais
          </Botao>
        </div>
      )}
      <HistoricoEditorial tipo="canais" id="lista" versao={base.atualizacoes['canais:lista']?.em} />
    </section>
  );
}
