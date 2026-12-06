/** SOMENTE DESENVOLVIMENTO. Carregado sob demanda e excluído do build de produção. */
import { useState } from 'react';
import { Wrench } from 'lucide-react';
import { Link } from 'react-router';
import { Interruptor } from '@/components/ui/Escolhas';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { useConexao } from '@/contexts/ConexaoContext';
import { SeletorPerfilDemo } from './SeletorPerfilDemo';

const ATALHOS = [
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
