/**
 * Editor de credenciais das integrações e dados do webhook do gateway.
 *
 * Compartilhado por C11 (/master/integracoes) e C13 (/master/integracoes/comunicacao).
 * O valor do segredo só sobe: depois de guardado, aparece apenas a origem, a dica
 * dos últimos caracteres e quem alterou por último.
 */
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { SeloStatus, type TomStatus } from '@/components/ui/SeloStatus';
import { useAvisos } from '@/components/feedback/Avisos';
import { servidorUrl } from '@/config/ambiente';
import { WEBHOOKS_GATEWAY, type WebhookGateway } from '@/config/integracoes';
import { usePermissao } from '@/hooks/usePermissao';
import { removerCredencial, salvarCredencial, testarIntegracao } from '@/services/integracoes';
import type { Operador } from '@/services/gestao';
import type { CampoCredencial, IntegracaoCredenciais, ResultadoTesteIntegracao } from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { formatarDataHora } from '@/utils/formatacao';

const errosDoCampo = (e: unknown): Record<string, string> =>
  e instanceof ErroEditorial ? Object.fromEntries(e.faltas.map((f) => [f.campo, f.texto])) : {};

const codigosDosEventos = (webhook: WebhookGateway): string =>
  webhook.grupos.flatMap((g) => g.eventos.map((e) => e.codigo)).join('\n');

function situacaoDaCredencial(c: CampoCredencial): { tom: TomStatus; selo: string; detalhe: string } {
  if (c.origem === 'banco') {
    const detalhe = [
      c.valorAtual ? `valor atual ${c.valorAtual}` : c.dica ? (c.dicaModo === 'inicio' ? `começa com ${c.dica}` : `termina em ${c.dica}`) : null,
      c.atualizadoEm ? `atualizada em ${formatarDataHora(c.atualizadoEm)}` : null,
      c.atualizadoPor ? `por ${c.atualizadoPor}` : null,
    ]
      .filter(Boolean)
      .join('. ');
    return { tom: 'sucesso', selo: 'Guardada no cofre', detalhe: detalhe || 'Valor guardado e cifrado.' };
  }
  if (c.origem === 'ambiente') {
    return { tom: 'informacao', selo: 'Variável de ambiente', detalhe: c.valorAtual ? `Valor atual: ${c.valorAtual}.` : 'Configurada no servidor. Ao salvar no cofre, o valor guardado passa a valer.' };
  }
  return { tom: 'neutro', selo: 'Não configurada', detalhe: 'Nenhum valor guardado para este campo.' };
}

/** Endereço do webhook e eventos recomendados para um provedor. */
export function SecaoWebhook({ webhook }: { webhook: WebhookGateway }) {
  const { mostrar } = useAvisos();

  const copiar = async (texto: string, mensagem: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      mostrar({ tom: 'sucesso', mensagem });
    } catch {
      mostrar({ tom: 'erro', mensagem: 'Não foi possível copiar automaticamente. Selecione o texto e copie.' });
    }
  };

  return (
    <section aria-labelledby={`webhook-${webhook.servico}`} className="flex flex-col gap-4 border-t border-borda pt-5">
      <CabecalhoSecao
        variante="admin"
        nivel={3}
        id={`webhook-${webhook.servico}`}
        titulo={webhook.titulo ?? 'Webhook do gateway'}
        descricao="Endereço que o provedor deve chamar e eventos recomendados para marcar no painel dele."
      />
      <div className="flex flex-col gap-2">
        <p className="text-admin-rotulo font-semibold">Endereço do webhook</p>
        {servidorUrl ? (
          <div className="flex flex-wrap items-center gap-3">
            <code className="min-w-0 break-all rounded-pequeno bg-fundo-secundario p-3 text-admin-legenda">{`${servidorUrl}${webhook.caminho}`}</code>
            <Botao tamanho="admin" variante="secundario" onClick={() => void copiar(`${servidorUrl}${webhook.caminho}`, 'Endereço do webhook copiado.')}>
              Copiar endereço
            </Botao>
          </div>
        ) : (
          <Alerta tom="atencao" titulo="O endereço do servidor não está configurado neste ambiente">
            Defina VITE_SERVIDOR_URL para exibir o endereço público do webhook.
          </Alerta>
        )}
        {!webhook.ativo && <Alerta tom="atencao" titulo="Esta rota ainda não está publicada">{webhook.observacao}</Alerta>}
        {webhook.ativo && webhook.observacao && <p className="text-admin-corpo text-texto-secundario">{webhook.observacao}</p>}
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-admin-rotulo font-semibold">Eventos recomendados</p>
          <Botao tamanho="admin" variante="secundario" onClick={() => void copiar(codigosDosEventos(webhook), 'Lista de eventos copiada.')}>
            Copiar lista
          </Botao>
        </div>
        {webhook.grupos.map((grupo) => (
          <div key={grupo.titulo} className="flex flex-col gap-2">
            <p className="text-admin-legenda font-semibold text-texto-secundario">{grupo.titulo}</p>
            <ul className="flex flex-col gap-1.5">
              {grupo.eventos.map((evento) => (
                <li key={evento.codigo} className="flex flex-wrap items-baseline gap-2 text-admin-corpo">
                  <code className="rounded-pequeno bg-fundo-secundario px-2 py-0.5 text-admin-legenda">{evento.codigo}</code>
                  <span>{evento.nome}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

interface EditorCredenciaisProps {
  servicos: IntegracaoCredenciais[];
  operador: Operador | null;
  /** Chamado depois de salvar ou remover, para recarregar os metadados. */
  aoAlterar?: () => void;
  mostrarWebhook?: boolean;
  /** Conteúdo extra dentro do painel de cada aba, por chave de serviço. */
  extras?: Partial<Record<string, ReactNode>>;
}

/**
 * Abas por serviço, com um único motivo e um único botão para o serviço inteiro:
 * salva os campos preenchidos e remove os marcados com "Remover ao salvar".
 */
export function EditorCredenciais({ servicos, operador, aoAlterar, mostrarWebhook = true, extras }: EditorCredenciaisProps) {
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [aba, setAba] = useState('');
  const [valores, setValores] = useState<Record<string, string>>({});
  const [remover, setRemover] = useState<Record<string, boolean>>({});
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [erros, setErros] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [testes, setTestes] = useState<Record<string, ResultadoTesteIntegracao>>({});
  const gerenciar = permitido('integracoes', 'gerenciar');

  const ativa = servicos.find((i) => i.chave === aba) ?? servicos[0] ?? null;
  const erroGeral = ativa ? erros[`${ativa.chave}:geral`] : undefined;
  const resultadoTeste = ativa ? testes[ativa.chave] : undefined;
  const webhookDaAba = ativa ? WEBHOOKS_GATEWAY.find((w) => w.servico === ativa.chave) : undefined;

  const chaveDoCampo = (servico: string, campo: string) => `${servico}:${campo}`;

  const trocarAba = (indice: number) => {
    const destino = servicos[indice];
    if (!destino) return;
    setAba(destino.chave);
    document.getElementById(`aba-${destino.chave}`)?.focus();
  };

  const aoTeclarAba = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    if (!servicos.length) return;
    if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      trocarAba((indice + 1) % servicos.length);
    } else if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      trocarAba((indice - 1 + servicos.length) % servicos.length);
    } else if (evento.key === 'Home') {
      evento.preventDefault();
      trocarAba(0);
    } else if (evento.key === 'End') {
      evento.preventDefault();
      trocarAba(servicos.length - 1);
    }
  };

  const errosDoServico = (e: unknown, servico: string): Record<string, string> =>
    Object.fromEntries(Object.entries(errosDoCampo(e)).map(([campo, texto]) => [`${servico}:${campo}`, texto]));

  const salvar = async (integracao: IntegracaoCredenciais) => {
    const servico = integracao.chave;
    const motivo = (motivos[servico] ?? '').trim();
    const valorNaTela = (c: IntegracaoCredenciais['campos'][number]): string => {
      const digitado = (valores[chaveDoCampo(servico, c.campo)] ?? '').trim();
      if (digitado) return digitado;
      return c.valorAtual ?? (c.opcoes?.length ? (c.opcoes[0]?.valor ?? '') : '');
    };
    const paraSalvar = integracao.campos.filter((c) => {
      const chave = chaveDoCampo(servico, c.campo);
      if (remover[chave]) return false;
      if ((valores[chave] ?? '').trim().length > 0) return true;
      // Lista de escolha ainda não guardada: o valor que está na tela precisa ser gravado,
      // mesmo que a pessoa não tenha mudado a opção padrão.
      return Boolean(c.opcoes?.length) && !c.valorAtual;
    });
    const paraRemover = integracao.campos.filter((c) => remover[chaveDoCampo(servico, c.campo)] && c.origem === 'banco');

    // Trocar um ambiente já configurado sem a chave correspondente deixaria a
    // integração apontando para um provedor onde a chave antiga não vale.
    const ambiente = integracao.campos.find((c) => c.campo === 'base_url' && c.opcoes?.length);
    const escolhido = ambiente ? valorNaTela(ambiente) : '';
    const chaveNova = (valores[chaveDoCampo(servico, 'api_key')] ?? '').trim();
    if (ambiente?.valorAtual && escolhido && escolhido !== ambiente.valorAtual && !chaveNova) {
      setErros({ [`${servico}:geral`]: 'Ao trocar entre Sandbox e Produção, informe também a chave de API do novo ambiente.' });
      return;
    }

    if (!paraSalvar.length && !paraRemover.length) {
      setErros({ [`${servico}:geral`]: 'Nada foi alterado. Preencha um valor ou marque uma credencial para remover.' });
      return;
    }
    if (motivo.length < 10) {
      setErros({ [`${servico}:motivo`]: 'Explique o motivo em pelo menos 10 caracteres. Ele vale para todas as alterações desta aba.' });
      return;
    }

    setOcupado(`salvar:${servico}`);
    setErros({});
    try {
      for (const c of paraSalvar) {
        await salvarCredencial(operador, { servico, campo: c.campo, valor: valorNaTela(c), motivo });
      }
      for (const c of paraRemover) {
        await removerCredencial(operador, { servico, campo: c.campo, motivo });
      }

      const aplicados = [...paraSalvar, ...paraRemover].map((c) => chaveDoCampo(servico, c.campo));
      setValores((v) => Object.fromEntries(Object.entries(v).filter(([chave]) => !aplicados.includes(chave))));
      setRemover((r) => Object.fromEntries(Object.entries(r).filter(([chave]) => !aplicados.includes(chave))));
      setMotivos((m) => ({ ...m, [servico]: '' }));
      const quantidade = aplicados.length;
      mostrar({
        tom: 'sucesso',
        mensagem: quantidade === 1 ? 'Uma alteração salva com segurança. Já vale no servidor.' : `${quantidade} alterações salvas com segurança. Já valem no servidor.`,
      });
      aoAlterar?.();
    } catch (e) {
      setErros(errosDoServico(e, servico));
      if (!(e instanceof ErroEditorial)) setErros((antigos) => ({ ...antigos, [`${servico}:geral`]: mensagemDeErro(e) }));
    } finally {
      setOcupado(null);
    }
  };

  const testar = async (servico: string) => {
    setOcupado(`teste:${servico}`);
    try {
      const resultado = await testarIntegracao(operador, servico);
      setTestes((t) => ({ ...t, [servico]: resultado }));
    } catch (e) {
      setTestes((t) => ({ ...t, [servico]: { ok: false, mensagem: mensagemDeErro(e) } }));
    } finally {
      setOcupado(null);
    }
  };

  if (!servicos.length) return null;

  return (
    <section aria-labelledby="int-gerenciar" className="flex flex-col gap-4">
      <CabecalhoSecao variante="admin" id="int-gerenciar" titulo="Credenciais por serviço" descricao="Escolha o serviço. Cada aba reúne os campos, um único motivo e um único botão de salvar." />
      <div role="tablist" aria-label="Serviços de integração" className="flex flex-wrap gap-2 border-b border-borda pb-2">
        {servicos.map((integracao, indice) => {
          const selecionada = integracao.chave === ativa?.chave;
          return (
            <button
              key={integracao.chave}
              id={`aba-${integracao.chave}`}
              role="tab"
              type="button"
              aria-selected={selecionada}
              aria-controls={`painel-${integracao.chave}`}
              tabIndex={selecionada ? 0 : -1}
              onClick={() => setAba(integracao.chave)}
              onKeyDown={(evento) => aoTeclarAba(evento, indice)}
              className={`altura-botao-admin rounded-pequeno border px-4 text-admin-corpo foco-visivel pressionavel ${selecionada ? 'border-borda-controle bg-card-selecionado font-semibold text-texto' : 'border-transparent text-texto-secundario hover:bg-card-selecionado'}`}
            >
              {integracao.nome}
            </button>
          );
        })}
      </div>
      {ativa && (
        <section role="tabpanel" id={`painel-${ativa.chave}`} aria-labelledby={`aba-${ativa.chave}`} tabIndex={0} className="flex flex-col gap-5 rounded-grande border border-borda bg-superficie p-5 foco-visivel">
          <CabecalhoSecao variante="admin" titulo={ativa.nome} descricao={ativa.finalidade} />
          <ul className="flex flex-col gap-5">
            {ativa.campos.map((c) => {
              const chave = chaveDoCampo(ativa.chave, c.campo);
              const situacao = situacaoDaCredencial(c);
              const marcado = remover[chave] === true;
              return (
                <li key={c.campo} className="flex flex-col gap-3 border-t border-borda pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeloStatus tom={situacao.tom} tamanho="admin">
                      {situacao.selo}
                    </SeloStatus>
                    <p className="text-admin-legenda text-texto-secundario">{situacao.detalhe}</p>
                  </div>
                  {gerenciar && (
                    <div className="grid gap-3 notebook:grid-cols-[1fr_auto] notebook:items-end">
                      {c.opcoes?.length ? (
                        <Seletor
                          tamanho="admin"
                          rotulo={c.rotulo}
                          name={chave}
                          value={valores[chave] ?? c.valorAtual ?? c.opcoes[0]?.valor ?? ''}
                          disabled={marcado}
                          onChange={(e) => setValores((v) => ({ ...v, [chave]: e.target.value }))}
                          opcoes={c.opcoes.map((o) => ({ valor: o.valor, texto: o.rotulo }))}
                          ajuda={c.ajuda ?? undefined}
                          erro={erros[`${ativa.chave}:valor`]}
                        />
                      ) : (
                        <Campo
                          tamanho="admin"
                          rotulo={c.rotulo}
                          name={chave}
                          type="password"
                          autoComplete="new-password"
                          value={valores[chave] ?? ''}
                          disabled={marcado}
                          onChange={(e) => setValores((v) => ({ ...v, [chave]: e.target.value }))}
                          ajuda={c.ajuda ?? undefined}
                          erro={erros[`${ativa.chave}:valor`]}
                        />
                      )}
                      {c.origem === 'banco' && (
                        <label htmlFor={`remover-${chave}`} className="flex min-h-10 items-center gap-2 text-admin-corpo">
                          <input id={`remover-${chave}`} type="checkbox" checked={marcado} onChange={(e) => setRemover((r) => ({ ...r, [chave]: e.target.checked }))} className="size-5" />
                          Remover ao salvar
                        </label>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {gerenciar && (
            <AreaTexto
              tamanho="admin"
              rotulo={`Motivo das alterações em ${ativa.nome}`}
              name={`motivo-${ativa.chave}`}
              value={motivos[ativa.chave] ?? ''}
              onChange={(e) => setMotivos((m) => ({ ...m, [ativa.chave]: e.target.value }))}
              erro={erros[`${ativa.chave}:motivo`]}
              ajuda="Um único motivo para todas as alterações desta aba. Fica registrado na auditoria, nunca o valor."
            />
          )}
          {erroGeral && <Alerta tom="erro" titulo={erroGeral} />}
          <div className="flex flex-wrap items-center gap-3">
            {gerenciar && (
              <Botao tamanho="admin" carregando={ocupado === `salvar:${ativa.chave}`} textoCarregando="Salvando" onClick={() => void salvar(ativa)}>
                Salvar alterações
              </Botao>
            )}
            {ativa.teste && (
              <Botao tamanho="admin" variante="secundario" carregando={ocupado === `teste:${ativa.chave}`} textoCarregando="Testando" disabled={!gerenciar} onClick={() => void testar(ativa.chave)}>
                Testar conexão
              </Botao>
            )}
          </div>
          {resultadoTeste && <Alerta tom={resultadoTeste.ok ? 'sucesso' : 'atencao'} titulo={resultadoTeste.mensagem} />}
          {mostrarWebhook && webhookDaAba && <SecaoWebhook webhook={webhookDaAba} />}
          {extras?.[ativa.chave]}
        </section>
      )}
    </section>
  );
}
