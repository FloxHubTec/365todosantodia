import { useState } from 'react';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { useOperador } from '@/features/administracao/comum';
import { cadastrarMidia, substituirArquivo, type ArquivoEscolhido } from '@/services/editorial';
import type { ArquivoMidia } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import type { TipoArquivo } from '@/utils/editorial';
import { CampoArquivo } from './comum';

const ROTULO_TIPO: Record<TipoArquivo, string> = { audio: 'Áudio', video: 'Vídeo gravado', imagem: 'Imagem (capa, fotografia ou institucional)', pdf: 'PDF (e-book ou material)', legenda: 'Legenda de vídeo' };
export const OPCOES_TIPO_ARQUIVO = (Object.keys(ROTULO_TIPO) as TipoArquivo[]).map((t) => ({ valor: t, texto: ROTULO_TIPO[t] }));

type Escolhido = ArquivoEscolhido & { duracaoSegundos: number | null };

/** Cadastro de um arquivo local na biblioteca única de mídias. Usado em toda a gestão. */
export function DialogoNovaMidia({ aberto, aoFechar, tipoInicial, tipoFixo, aoCadastrar }: { aberto: boolean; aoFechar: () => void; tipoInicial: TipoArquivo; tipoFixo?: boolean; aoCadastrar: (m: ArquivoMidia) => void }) {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [tipo, setTipo] = useState<TipoArquivo>(tipoInicial);
  const [arquivo, setArquivo] = useState<Escolhido | null>(null);
  const [nome, setNome] = useState('');
  const [origem, setOrigem] = useState('');
  const [direitos, setDireitos] = useState('');
  const [autor, setAutor] = useState('');
  const [download, setDownload] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const fechar = () => {
    setArquivo(null);
    setErro(null);
    aoFechar();
  };
  const salvar = async () => {
    if (!arquivo) return setErro('Escolha o arquivo.');
    setSalvando(true);
    try {
      const m = await cadastrarMidia(operador, tipo, arquivo, { nome: nome || arquivo.nome.replace(/\.[^.]+$/, ''), origem, direitos, autor: autor || null, permiteDownload: download, duracaoSegundos: arquivo.duracaoSegundos, paginas: null });
      mostrar({ tom: 'sucesso', mensagem: 'Mídia cadastrada na biblioteca.' });
      aoCadastrar(m);
      fechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialogo
      tamanho="admin"
      aberto={aberto}
      aoFechar={fechar}
      titulo="Cadastrar mídia"
      descricao="O arquivo fica neste aparelho durante a demonstração. Ele pode ser usado em vários conteúdos sem cópia."
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={fechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Cadastrando">
            Cadastrar mídia
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!tipoFixo && <Seletor tamanho="admin" rotulo="Tipo de mídia" value={tipo} onChange={(e) => { setTipo(e.target.value as TipoArquivo); setArquivo(null); }} opcoes={OPCOES_TIPO_ARQUIVO} />}
        <CampoArquivo key={tipo} tipo={tipo} rotulo="Arquivo" aoEscolher={setArquivo} />
        <Campo tamanho="admin" rotulo="Nome na biblioteca" value={nome} onChange={(e) => setNome(e.target.value)} ajuda="Sem preencher, usamos o nome do arquivo." maxLength={120} />
        <Campo tamanho="admin" rotulo="Origem" value={origem} onChange={(e) => setOrigem(e.target.value)} ajuda="Exemplo: gravação da equipe, banco de imagens licenciado." maxLength={120} />
        <AreaTexto tamanho="admin" rotulo="Direitos de uso" value={direitos} onChange={(e) => setDireitos(e.target.value)} rows={2} maxLength={300} obrigatorio ajuda="Quem autorizou e em que condições. Sem autorização, não cadastre." />
        <Campo tamanho="admin" rotulo="Autor ou responsável" value={autor} onChange={(e) => setAutor(e.target.value)} maxLength={120} />
        <CaixaSelecao tamanho="admin" rotulo="Permitir download pelo assinante" checked={download} onChange={(e) => setDownload(e.target.checked)} />
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível cadastrar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

/**
 * Troca do arquivo de uma mídia. Correção do mesmo material mantém a identidade; material
 * diferente deve virar um novo conteúdo, para não confundir o histórico de quem já recebeu.
 */
export function DialogoTrocarArquivo({ midia, aberto, aoFechar, aoTrocar }: { midia: ArquivoMidia; aberto: boolean; aoFechar: () => void; aoTrocar: () => void }) {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [arquivo, setArquivo] = useState<Escolhido | null>(null);
  const [motivo, setMotivo] = useState('');
  const [mesmoMaterial, setMesmoMaterial] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const tipo = midia.tipo as TipoArquivo;

  const salvar = async () => {
    if (!arquivo) return setErro('Escolha o novo arquivo.');
    if (!mesmoMaterial) return setErro('Confirme que é o mesmo material corrigido. Material diferente deve ser cadastrado como novo conteúdo.');
    setSalvando(true);
    try {
      const nova = await substituirArquivo(operador, midia.id, arquivo, motivo);
      mostrar({ tom: 'sucesso', mensagem: `Arquivo trocado. Versão ${nova.versao} em uso; a anterior ficou no histórico.` });
      aoTrocar();
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialogo
      tamanho="admin"
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Trocar arquivo"
      descricao={`${midia.nome}, versão ${midia.versao}. Os conteúdos que usam esta mídia passam a mostrar o novo arquivo.`}
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Trocando">
            Trocar arquivo
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <CampoArquivo tipo={tipo} rotulo="Novo arquivo" aoEscolher={setArquivo} />
        <AreaTexto tamanho="admin" rotulo="O que mudou" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={200} obrigatorio ajuda="Exemplo: áudio regravado com menos ruído." />
        <CaixaSelecao tamanho="admin" rotulo="É o mesmo material, só corrigido" descricao="Quem já recebeu continua com o registro da versão que recebeu. Para material diferente, cadastre um novo conteúdo." checked={mesmoMaterial} onChange={(e) => setMesmoMaterial(e.target.checked)} />
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível trocar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
