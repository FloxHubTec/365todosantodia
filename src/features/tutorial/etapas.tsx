/**
 * Etapas do tutorial do primeiro acesso (PROMPT 04, seção 13). As ilustrações são
 * demonstrações visuais, não as telas reais dos módulos (construídas nos próximos prompts).
 */
import type { ReactNode } from 'react';
import { BookOpen, CalendarCheck, CircleHelp, Compass, Download, Headphones, House, Lock, Play, Type, User, Wind, type LucideIcon } from 'lucide-react';
import logo from '@/assets/logotipo-365-256.webp';

export interface EtapaTutorial {
  id: string;
  titulo: string;
  texto: string[];
  /** Descrição da ilustração para leitores de tela. */
  descricaoIlustracao: string;
  ilustracao: ReactNode;
}

function Exemplo({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-5">
      <p className="sobretitulo text-sobretitulo text-texto-secundario">Exemplo</p>
      {children}
    </div>
  );
}

function BotaoExemplo({ icone: Icone, texto }: { icone: LucideIcon; texto: string }) {
  return (
    <span className="inline-flex items-center gap-2 self-start rounded-medio bg-primaria px-5 py-3 font-semibold text-texto-sobre-primaria outline-2 outline-offset-2 outline-destaque">
      <Icone aria-hidden size={22} /> {texto}
    </span>
  );
}

function LinhaExemplo({ icone: Icone, texto, destaque }: { icone: LucideIcon; texto: string; destaque?: boolean }) {
  return (
    <span className={destaque ? 'flex items-center gap-3 rounded-medio bg-card-selecionado px-3 py-2 font-semibold text-destaque' : 'flex items-center gap-3 px-3 py-2'}>
      <Icone aria-hidden size={22} /> {texto}
    </span>
  );
}

export const ETAPAS_TUTORIAL: EtapaTutorial[] = [
  {
    id: 'boas-vindas',
    titulo: 'Que bom ter você aqui',
    texto: ['Neste aplicativo, você encontrará conteúdos para cuidar da sua fé, das suas emoções e da sua vida.', 'Vamos mostrar, em poucos passos, onde fica cada coisa.'],
    descricaoIlustracao: 'Logotipo do 365 Todo Santo Dia',
    ilustracao: <img src={logo} alt="" width={128} height={128} className="mx-auto rounded-total" />,
  },
  {
    id: 'audios',
    titulo: 'Ouvir os áudios',
    texto: ['Na tela Hoje, você encontra o áudio do dia com o Padre Alex.', 'É só tocar no botão "Ouvir áudio de hoje".'],
    descricaoIlustracao: 'Exemplo do cartão Sua pausa diária com o botão Ouvir áudio de hoje em destaque',
    ilustracao: (
      <Exemplo>
        <p className="sobretitulo text-sobretitulo text-destaque">Sua pausa diária</p>
        <p className="font-titulo text-titulo-destaque font-semibold">Áudio de hoje</p>
        <BotaoExemplo icone={Play} texto="Ouvir áudio de hoje" />
      </Exemplo>
    ),
  },
  {
    id: 'explorar',
    titulo: 'Encontrar outros conteúdos',
    texto: ['Na área Explorar ficam áudios, aulas, jornadas, orações e materiais.', 'Ela está na barra de baixo, ao lado de Hoje.'],
    descricaoIlustracao: 'Exemplo da barra de navegação com Explorar em destaque',
    ilustracao: (
      <Exemplo>
        <span className="grid grid-cols-2 gap-2 text-apoio">
          <LinhaExemplo icone={House} texto="Hoje" />
          <LinhaExemplo icone={Compass} texto="Explorar" destaque />
          <LinhaExemplo icone={BookOpen} texto="Diário" />
          <LinhaExemplo icone={User} texto="Perfil" />
        </span>
      </Exemplo>
    ),
  },
  {
    id: 'diario',
    titulo: 'Escrever no diário',
    texto: ['No Diário da Vida Real, você registra pensamentos, sentimentos e reflexões.', 'É o seu espaço pessoal. O que você escreve não aparece para a equipe do aplicativo.'],
    descricaoIlustracao: 'Exemplo do diário com aviso de que é um espaço privado',
    ilustracao: (
      <Exemplo>
        <p className="font-titulo text-titulo-destaque font-semibold">Meu Diário</p>
        <p className="flex items-center gap-2 text-apoio text-texto-secundario">
          <Lock aria-hidden size={18} /> Só você vê o que escreve aqui.
        </p>
      </Exemplo>
    ),
  },
  {
    id: 'planner',
    titulo: 'Organizar a rotina',
    texto: ['No Planner 365, você organiza tarefas, hábitos e prioridades do seu dia.'],
    descricaoIlustracao: 'Exemplo de lista de tarefas do Planner 365',
    ilustracao: (
      <Exemplo>
        <p className="font-titulo text-titulo-destaque font-semibold">Meu Planner</p>
        <span className="flex flex-col gap-1 text-apoio">
          <LinhaExemplo icone={CalendarCheck} texto="Caminhar 20 minutos" />
          <LinhaExemplo icone={CalendarCheck} texto="Ligar para minha irmã" />
        </span>
      </Exemplo>
    ),
  },
  {
    id: 'pausa',
    titulo: 'Momentos de acolhimento',
    texto: ['Em "Preciso de uma Pausa", você encontra áudios e reflexões para diferentes momentos da vida.', 'É um apoio para o dia a dia. Não substitui atendimento profissional nem serviço de emergência.'],
    descricaoIlustracao: 'Exemplo do módulo Preciso de uma Pausa',
    ilustracao: (
      <Exemplo>
        <LinhaExemplo icone={Wind} texto="Preciso de uma Pausa" destaque />
        <LinhaExemplo icone={Headphones} texto="Áudios e reflexões" />
      </Exemplo>
    ),
  },
  {
    id: 'sem-internet',
    titulo: 'Usar sem internet',
    texto: ['Alguns conteúdos podem ser baixados para ouvir sem internet.', 'Para isso, é preciso baixar antes, enquanto estiver conectado. Nem todo conteúdo fica disponível sem internet.'],
    descricaoIlustracao: 'Exemplo do botão Baixar em um conteúdo',
    ilustracao: (
      <Exemplo>
        <p className="font-semibold">Oração da manhã</p>
        <BotaoExemplo icone={Download} texto="Baixar" />
      </Exemplo>
    ),
  },
  {
    id: 'perfil-ajuda',
    titulo: 'Perfil e ajuda',
    texto: ['Em Perfil, você encontra Minha assinatura, Ajustar visualização e Ajuda com o aplicativo.', 'Se tiver dúvidas sobre como usar o aplicativo, procure a Ajuda.'],
    descricaoIlustracao: 'Exemplo das opções do Perfil',
    ilustracao: (
      <Exemplo>
        <span className="flex flex-col gap-1 text-apoio">
          <LinhaExemplo icone={User} texto="Meu Perfil" />
          <LinhaExemplo icone={CalendarCheck} texto="Minha assinatura" />
          <LinhaExemplo icone={Type} texto="Ajustar visualização" />
          <LinhaExemplo icone={CircleHelp} texto="Ajuda com o aplicativo" destaque />
        </span>
      </Exemplo>
    ),
  },
  {
    id: 'final',
    titulo: 'Tudo pronto',
    texto: ['Você pode rever esta apresentação quando quiser, em Ajuda com o aplicativo.', 'Vamos começar?'],
    descricaoIlustracao: 'Logotipo do 365 Todo Santo Dia',
    ilustracao: <img src={logo} alt="" width={128} height={128} className="mx-auto rounded-total" />,
  },
];
