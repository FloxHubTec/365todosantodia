/**
 * Regra de acesso a um conteúdo no servidor.
 *
 * Espelha o essencial da Fase 1: conta ativa, conteúdo visível, acesso
 * institucional para a equipe ativa (RN-02.10), assinatura vigente e plano que
 * libera o item. Diário e dados íntimos não entram aqui.
 */
import { clienteServidor } from './clienteServidor';
import { PLANO_GRATIS } from './checkout';
import { ErroApi } from './erros';

export type MotivoAcesso =
  | 'liberado'
  | 'conta_inativa'
  | 'nao_publicado'
  | 'indisponivel'
  | 'expirado'
  | 'sem_assinatura'
  | 'plano_nao_libera';

export interface AcessoConteudo {
  podeVer: boolean;
  motivo: MotivoAcesso;
}

/** Dia civil em America/Recife, igual ao aplicativo. */
function hojeEmRecife(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date());
}

export async function avaliarAcessoConteudo(usuarioId: string, conteudoId: string): Promise<AcessoConteudo> {
  const cliente = clienteServidor();
  const hoje = hojeEmRecife();

  const { data: usuario, error: erroUsuario } = await cliente
    .from('usuarios')
    .select('id, tipo, situacao')
    .eq('id', usuarioId)
    .maybeSingle();
  if (erroUsuario) throw new ErroApi('INTERNO', 'Não foi possível conferir sua conta agora.', { causa: erroUsuario });
  if (!usuario || usuario.situacao !== 'ativo') return { podeVer: false, motivo: 'conta_inativa' };

  const { data: conteudo, error: erroConteudo } = await cliente
    .from('conteudos')
    .select('id, tipo_midia, status_editorial, publicar_em, indisponivel, validade_ate')
    .eq('id', conteudoId)
    .maybeSingle();
  if (erroConteudo) throw new ErroApi('INTERNO', 'Não foi possível conferir o conteúdo agora.', { causa: erroConteudo });
  if (!conteudo) return { podeVer: false, motivo: 'nao_publicado' };

  const equipe = usuario.tipo === 'administrador' || usuario.tipo === 'master';
  const publicado =
    conteudo.status_editorial === 'publicado' ||
    (conteudo.status_editorial === 'programado' &&
      conteudo.publicar_em !== null &&
      new Date(conteudo.publicar_em as string) <= new Date());
  if (!publicado && !equipe) return { podeVer: false, motivo: 'nao_publicado' };
  if (conteudo.indisponivel) return { podeVer: false, motivo: 'indisponivel' };
  if (conteudo.validade_ate && (conteudo.validade_ate as string) < hoje) return { podeVer: false, motivo: 'expirado' };

  // Acesso institucional: a equipe ativa usa o acervo sem assinatura comercial.
  if (equipe) return { podeVer: true, motivo: 'liberado' };

  const { data: assinante } = await cliente.from('assinantes').select('id').eq('usuario_id', usuarioId).maybeSingle();
  if (!assinante) return { podeVer: false, motivo: 'sem_assinatura' };

  const { data: assinatura } = await cliente
    .from('assinaturas')
    .select('plano_id, situacao, vencimento')
    .eq('assinante_id', assinante.id)
    .order('criado_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  const vigente =
    assinatura !== null &&
    assinatura.situacao === 'ativa' &&
    (!assinatura.vencimento || (assinatura.vencimento as string) >= hoje);
  if (!vigente || !assinatura) return { podeVer: false, motivo: 'sem_assinatura' };

  const { data: vinculos } = await cliente.from('conteudo_planos').select('plano_id').eq('conteudo_id', conteudoId);
  const planos = (vinculos ?? []).map((v) => v.plano_id as string);
  // Período grátis: só o que foi marcado para ele, e nunca e-book.
  if (assinatura.plano_id === PLANO_GRATIS) {
    const aberto = planos.includes(PLANO_GRATIS) && conteudo.tipo_midia !== 'pdf';
    return aberto ? { podeVer: true, motivo: 'liberado' } : { podeVer: false, motivo: 'plano_nao_libera' };
  }
  const pagos = planos.filter((id) => id !== PLANO_GRATIS);
  if (pagos.length > 0 && !pagos.includes(assinatura.plano_id as string)) {
    return { podeVer: false, motivo: 'plano_nao_libera' };
  }

  return { podeVer: true, motivo: 'liberado' };
}
