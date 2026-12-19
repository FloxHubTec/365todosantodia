/**
 * Credenciais das integrações no servidor Next.
 *
 * A chave privilegiada e a chave mestra do cofre ficam só no servidor. Aqui o
 * navegador envia a intenção com o token da sessão e recebe só metadados.
 */
import type { IntegracaoCredenciais, ResultadoCriacaoModeloWhatsapp, ResultadoSincronizacaoWhatsapp, ResultadoTesteEmail, ResultadoTesteIntegracao, ResultadoTesteWhatsapp, ResultadoVerificacaoModeloWhatsapp } from '@/types';
import type { IntegracoesRepository } from '../contratos';
import { clienteSupabase } from './cliente';
import { chamarServidor } from './servidor';

export const integracoesSupabase: IntegracoesRepository = {
  async listar() {
    const resposta = await chamarServidor<{ integracoes: IntegracaoCredenciais[] }>(clienteSupabase, '/api/integracoes');
    return resposta.integracoes;
  },
  async salvar(entrada) {
    await chamarServidor(clienteSupabase, '/api/integracoes', entrada);
  },
  async remover(entrada) {
    await chamarServidor(clienteSupabase, '/api/integracoes', { ...entrada, remover: true });
  },
  testar(servico) {
    return chamarServidor<ResultadoTesteIntegracao>(clienteSupabase, '/api/integracoes/testar', { servico });
  },
  sincronizarModelosWhatsapp() {
    return chamarServidor<ResultadoSincronizacaoWhatsapp>(clienteSupabase, '/api/integracoes/whatsapp/modelos', {});
  },
  criarModeloWhatsapp(entrada) {
    return chamarServidor<ResultadoCriacaoModeloWhatsapp>(clienteSupabase, '/api/integracoes/whatsapp/modelos/criar', entrada);
  },
  verificarModeloWhatsapp(entrada) {
    return chamarServidor<ResultadoVerificacaoModeloWhatsapp>(clienteSupabase, '/api/integracoes/whatsapp/modelos/status', entrada);
  },
  enviarTesteWhatsapp(entrada) {
    return chamarServidor<ResultadoTesteWhatsapp>(clienteSupabase, '/api/integracoes/whatsapp/teste', entrada);
  },
  enviarTesteEmail(entrada) {
    return chamarServidor<ResultadoTesteEmail>(clienteSupabase, '/api/integracoes/email/teste', entrada);
  },
};
