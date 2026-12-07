/**
 * Exportação autorizada (PROMPT 09, seção 37): a pessoa escolhe as colunas, vê quantos registros
 * saem e é avisada quando o arquivo leva dados de contato. O arquivo fica só neste aparelho.
 */
import { useState } from 'react';
import { Download } from 'lucide-react';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { mensagemDeErro } from '@/types/erros';
import { salvarNoAparelho } from '@/utils/arquivo';
import { formatarNumero } from '@/utils/formatacao';

export interface ColunaExportavel<C extends string> {
  chave: C;
  titulo: string;
  /** E-mail e telefone: dado pessoal de contato. */
  contato?: boolean;
}

interface Props<C extends string> {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  /** Quantos registros vão no arquivo, já considerando filtros e marcações. */
  quantidade: number;
  descricao: string;
  colunas: ColunaExportavel<C>[];
  aoExportar: (colunas: C[]) => Promise<{ nome: string; conteudo: string }>;
}

export function DialogoExportacao<C extends string>({ aberto, aoFechar, titulo, quantidade, descricao, colunas, aoExportar }: Props<C>) {
  const [escolhidas, setEscolhidas] = useState<C[]>(() => colunas.filter((c) => !c.contato).map((c) => c.chave));
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { mostrar } = useAvisos();
  const comContato = colunas.some((c) => c.contato && escolhidas.includes(c.chave));

  const exportar = async () => {
    setEnviando(true);
    setErro(null);
    try {
      const arquivo = await aoExportar(escolhidas);
      salvarNoAparelho(arquivo.nome, arquivo.conteudo, 'text/csv');
      mostrar({ tom: 'sucesso', mensagem: `Arquivo gerado com ${formatarNumero(quantidade)} ${quantidade === 1 ? 'registro' : 'registros'}. A exportação ficou registrada.` });
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={titulo}
      descricao={descricao}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" icone={Download} onClick={() => void exportar()} carregando={enviando} textoCarregando="Gerando arquivo" disabled={escolhidas.length === 0 || quantidade === 0}>
            Exportar CSV
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-admin-corpo">
          <span className="font-semibold">{formatarNumero(quantidade)}</span> {quantidade === 1 ? 'registro será exportado' : 'registros serão exportados'}.
        </p>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-admin-rotulo font-semibold">Colunas do arquivo</legend>
          {colunas.map((c) => (
            <CaixaSelecao
              key={c.chave}
              tamanho="admin"
              rotulo={c.titulo}
              descricao={c.contato ? 'Dado pessoal de contato' : undefined}
              checked={escolhidas.includes(c.chave)}
              onChange={(e) => setEscolhidas((atual) => (e.target.checked ? [...atual, c.chave] : atual.filter((x) => x !== c.chave)))}
            />
          ))}
        </fieldset>
        {comContato && (
          <Alerta tom="atencao" titulo="O arquivo terá dados de contato">
            Use só para a finalidade autorizada e não compartilhe fora da equipe.
          </Alerta>
        )}
        <p className="text-admin-legenda text-texto-secundario">Diário, registros emocionais, senhas e dados de cartão nunca entram na exportação.</p>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível exportar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
