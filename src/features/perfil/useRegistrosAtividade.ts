import { useMemo } from 'react';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import { montarRegistros } from '@/services/jornada365';

/**
 * Registros de atividade da própria pessoa, montados do uso que já existe (BibliotecaPessoal).
 * Usado por Minha Jornada 365, Meu progresso e Meu histórico: uma fonte, três visões.
 */
export function useRegistrosAtividade() {
  const { progresso, praticas, participacoes, carregado } = useBibliotecaPessoal();
  const ids = [...new Set([...progresso.keys(), ...praticas.map((p) => p.conteudoId)])];
  const chave = `${ids.join(',')}|${[...participacoes.values()].map((p) => `${p.jornadaId}:${p.atualizadoEm}`).join(',')}|${praticas.length}`;
  const consulta = useConsulta(async () => {
    const [jornadas, conteudos] = await Promise.all([listarJornadas(), ids.length ? listarConteudos({ ids }) : Promise.resolve([])]);
    return { jornadas, conteudos };
  }, [chave]);
  const fontes = consulta.dados;
  const registros = useMemo(
    () => (fontes ? montarRegistros({ progresso: [...progresso.values()], praticas, participacoes: [...participacoes.values()], conteudos: fontes.conteudos, jornadas: fontes.jornadas }) : []),
    [fontes, progresso, praticas, participacoes],
  );
  return {
    carregando: !carregado || (consulta.situacao === 'carregando' && !fontes),
    erro: consulta.situacao === 'erro',
    recarregar: consulta.recarregar,
    registros,
    jornadas: fontes?.jornadas ?? [],
    conteudos: fontes?.conteudos ?? [],
  };
}
