/**
 * C02 · Painel do ADM Master (PROMPT 14, seções 3 e 4): visão executiva com indicadores ligados às
 * listas e a navegação global por área. Reutiliza os módulos existentes; nada é duplicado.
 */
import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { EstadoErro } from '@/components/ui/Estados';
import { provedorDados } from '@/config/ambiente';
import { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { obterPainelExecutivo } from '@/services/painelMaster';
import { mensagemDeErro } from '@/types/erros';
import { formatarMoeda, formatarNumero } from '@/utils/formatacao';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

/** Seção 4: áreas do ADM Master, cada uma levando ao módulo que já existe. */
const AREAS: Array<{ titulo: string; itens: Array<[string, string]> }> = [
  { titulo: 'Administração 365', itens: [['Assinantes', '/admin/assinantes'], ['Administração 365', '/admin'], ['Conteúdos', '/admin/conteudos'], ['Distribuição', '/admin/editorial/central'], ['Automações', '/admin/automacoes']] },
  { titulo: 'Financeiro', itens: [['Financeiro consolidado', '/master/financeiro'], ['Beneficiários', '/master/financeiro/beneficiarios'], ['Regras de split', '/master/financeiro/regras'], ['Todos os saques', '/master/financeiro/saques']] },
  { titulo: 'Governança', itens: [['Administradores', '/master/administradores'], ['Funções e permissões', '/master/funcoes'], ['Simulador de permissões', '/master/permissoes/simulador'], ['Usuários', '/master/usuarios']] },
  { titulo: 'Suporte e monitoramento', itens: [['Central de suporte técnico', '/master/suporte'], ['Monitoramento', '/master/infraestrutura'], ['Logs e auditoria', '/master/auditoria']] },
  { titulo: 'Plataforma', itens: [['Integrações', '/master/integracoes'], ['Configurações', '/master/configuracoes'], ['Privacidade e LGPD', '/master/privacidade'], ['Motor de distribuição', '/master/distribuicao']] },
];

export function PainelMaster() {
  const operador = useOperador();
  const consulta = useConsulta(() => obterPainelExecutivo(operador), [operador]);
  const d = consulta.dados;
  return (
    <>
      <CabecalhoPagina variante="admin" sobretitulo="ADM Master FloxHub" titulo="Painel Master" descricao="Visão executiva, governança, suporte e auditoria da plataforma." />
      <div className="flex flex-col gap-10">
        <section aria-labelledby="sec-pm-exec" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-pm-exec" titulo="Visão executiva" descricao="Cada número abre a lista que o compõe. Disponibilidade e desempenho ainda não são medidos." />
          {consulta.situacao === 'erro' ? (
            <EstadoErro tamanho="admin" titulo="Não foi possível carregar os indicadores" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
          ) : (
            <>
              {d && d.falhas.length > 0 && (
                <Alerta tom="atencao" titulo="Alguns indicadores não carregaram">
                  <ul className="list-disc pl-5">
                    {d.falhas.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <Botao tamanho="adminPequeno" variante="secundario" className="mt-3" onClick={consulta.recarregar}>
                    Tentar de novo
                  </Botao>
                </Alerta>
              )}
              <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3 desktop:grid-cols-4">
                {(d?.indicadores ?? Array.from({ length: 8 }, () => null)).map((i, n) =>
                  i ? (
                    <CartaoMetrica key={i.chave} titulo={i.titulo} valor={i.valor} formatar={i.formato === 'moeda' ? formatarMoeda : formatarNumero} periodo={i.periodo} para={i.para} />
                  ) : (
                    <CartaoMetrica key={n} titulo="Carregando" valor={null} periodo="" carregando />
                  ),
                )}
              </div>
            </>
          )}
        </section>
        <section aria-labelledby="sec-pm-sit" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-pm-sit" titulo="Situação operacional" />
          {provedorDados === 'mock' ? (
            <Alerta tom="informacao" titulo="Demonstração local">
              Sem servidor, sem cobrança real e sem envio de mensagens. Os dados são fictícios e ficam neste aparelho.{d?.regraVigente ? ` Regra de split vigente: ${d.regraVigente.versao}.` : ''}
            </Alerta>
          ) : (
            <Alerta tom="informacao" titulo="Operação conectada">
              Os indicadores vêm da base de produção no Supabase e do servidor da aplicação. Nenhum dado fictício é exibido.
            </Alerta>
          )}
          {d?.alertas.map((a) => (
            <Alerta key={a.texto} tom="atencao" titulo={a.texto}>
              <Link to={a.para} className={link}>
                Ver a lista
              </Link>
            </Alerta>
          ))}
        </section>
        <section aria-labelledby="sec-pm-nav" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-pm-nav" titulo="Navegação global" descricao="Os módulos da Administração 365 e as áreas exclusivas do ADM Master." />
          <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
            {AREAS.filter((a) => a.itens.length > 0).map((a) => (
              <nav key={a.titulo} aria-label={a.titulo} className="flex flex-col gap-2 rounded-grande border border-borda bg-superficie p-4">
                <p className="flex items-center gap-2 text-admin-corpo font-semibold">
                  {a.titulo === 'Governança' && <ShieldCheck aria-hidden size={18} className="shrink-0 text-primaria" />}
                  {a.titulo}
                </p>
                <ul className="flex flex-col gap-1">
                  {a.itens.map(([t, para]) => (
                    <li key={para}>
                      <Link to={para} className={`${link} toque-minimo inline-flex items-center`}>
                        {t}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <p className="text-admin-legenda text-texto-secundario">Logs e auditoria: acesso exclusivo do ADM Master. Não pode ser delegado.</p>
        </section>
      </div>
    </>
  );
}
