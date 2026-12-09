/** SOMENTE DESENVOLVIMENTO. Carregado sob demanda e excluído do build de produção. */
import { useState } from 'react';
import { Wrench } from 'lucide-react';
import { Link } from 'react-router';
import { Botao } from '@/components/ui/Botao';
import { Seletor } from '@/components/ui/Campo';
import { Interruptor } from '@/components/ui/Escolhas';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { CENARIOS, simularAssinatura, type CenarioAssinatura } from '@/services/demonstracao';
import { SeletorPerfilDemo } from './SeletorPerfilDemo';

const ATALHOS = [
  ['Boas-vindas', '/boas-vindas'],
  ['Tutorial', '/tutorial'],
  ['Minha assinatura', '/app/perfil/assinatura'],
  ['Assinante', '/app/hoje'],
  ['Administração 365', '/admin'],
  ['ADM Master', '/master'],
  ['Logs e Auditoria (exclusivo Master)', '/master/auditoria'],
  ['Catálogo do Design System', '/dev/design-system'],
  ['Página inexistente', '/app/pagina-que-nao-existe'],
] as const;

export default function PainelDesenvolvimento() {
  const [aberto, setAberto] = useState(false);
  const { simulandoOffline, simularOffline } = useConexao();
  return (
    <>
      <button
        type="button"
        data-desenvolvimento
        onClick={() => setAberto(true)}
        className="camada-aviso fixed bottom-24 left-3 inline-flex items-center gap-2 rounded-total border border-borda-controle bg-superficie px-3 py-2 text-legenda font-semibold text-texto shadow-elevacao-2 foco-visivel"
      >
        <Wrench aria-hidden size={16} /> Desenvolvimento
      </button>
      <Dialogo aberto={aberto} aoFechar={() => setAberto(false)} titulo="Ferramentas de desenvolvimento" descricao="Visível só no ambiente local. Nada aqui existe no aplicativo publicado." variante="gaveta" tamanho="admin">
        <section className="flex flex-col gap-3">
          <h3 className="font-semibold">Perfil de demonstração</h3>
          <SeletorPerfilDemo aoEscolher={() => setAberto(false)} />
        </section>
        <SimuladorAssinatura />
        <section className="mt-6 flex flex-col gap-3 border-t border-divisor pt-4">
          <h3 className="font-semibold">Conexão</h3>
          <Interruptor rotulo="Simular sem internet" descricao="Mostra os estados offline sem desligar a rede." ligado={simulandoOffline} aoMudar={simularOffline} tamanho="admin" />
        </section>
        <section className="mt-6 flex flex-col gap-2 border-t border-divisor pt-4">
          <h3 className="font-semibold">Atalhos</h3>
          <ul className="flex flex-col gap-1">
            {ATALHOS.map(([texto, para]) => (
              <li key={para}>
                <Link to={para} onClick={() => setAberto(false)} className="text-link underline underline-offset-4 foco-visivel rounded-pequeno">
                  {texto}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </Dialogo>
    </>
  );
}

/** Troca a situação da assinatura do assinante conectado para ver cada fluxo (RN-02). */
function SimuladorAssinatura() {
  const { sessao, recarregar } = useSessao();
  const [cenario, setCenario] = useState<CenarioAssinatura>('ativa');
  const [aplicando, setAplicando] = useState(false);
  const assinanteId = sessao?.assinante?.id;
  if (!assinanteId) return null;

  const aplicar = async () => {
    setAplicando(true);
    try {
      await simularAssinatura(assinanteId, cenario);
      await recarregar();
    } finally {
      setAplicando(false);
    }
  };

  return (
    <section className="mt-6 flex flex-col gap-3 border-t border-divisor pt-4">
      <h3 className="font-semibold">Situação da assinatura</h3>
      <Seletor
        rotulo="Simular situação"
        ajuda="Vale só para este aparelho. O número do assinante não muda."
        tamanho="admin"
        opcoes={CENARIOS}
        value={cenario}
        onChange={(e) => setCenario(e.target.value as CenarioAssinatura)}
      />
      <Botao variante="secundario" tamanho="compacto" carregando={aplicando} onClick={() => void aplicar()}>
        Aplicar situação
      </Botao>
    </section>
  );
}
