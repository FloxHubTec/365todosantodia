import { HandHeart, Heart, Sun, type LucideIcon } from 'lucide-react';
import { Navigate } from 'react-router';
import logo from '@/assets/logotipo-365-256.webp';
import { BotaoLink } from '@/components/ui/Botao';
import { Carregando } from '@/components/ui/Carregando';
import { useSessao } from '@/contexts/SessaoContext';
import { LinksApoio } from '@/features/acesso/LinksApoio';
import { INICIO_POR_PERFIL } from '@/routes/destinos';

const PILARES: Array<{ icone: LucideIcon; titulo: string; texto: string }> = [
  { icone: HandHeart, titulo: 'Espiritualidade', texto: 'Áudios, orações e reflexões para a sua fé.' },
  { icone: Heart, titulo: 'Saúde emocional', texto: 'Pausas e conteúdos para cuidar das emoções.' },
  { icone: Sun, titulo: 'Vida cotidiana', texto: 'Diário e planner para organizar o seu dia.' },
];

/** A02 Boas-vindas. Quem já está conectado segue direto para o início. */
export function BoasVindas() {
  const { sessao, carregando } = useSessao();
  if (carregando) return <Carregando />;
  if (sessao) return <Navigate to={INICIO_POR_PERFIL[sessao.perfil]} replace />;
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col items-center gap-4 text-center">
        <img src={logo} alt="" width={120} height={120} className="rounded-total" />
        <p className="sobretitulo text-sobretitulo text-destaque">365 Todo Santo Dia</p>
        <h1 className="font-titulo text-titulo-tela font-semibold">Um lugar para cuidar da vida enquanto ela acontece.</h1>
        <p className="text-texto-secundario">Conteúdos do Padre Alex e ferramentas simples para acompanhar você todos os dias.</p>
      </header>

      <ul className="flex flex-col gap-3" aria-label="Pilares do aplicativo">
        {PILARES.map(({ icone: Icone, titulo, texto }) => (
          <li key={titulo} className="flex items-center gap-4 rounded-grande border border-borda bg-card p-4">
            <Icone aria-hidden size={28} strokeWidth={1.75} className="shrink-0 text-destaque" />
            <span className="flex flex-col">
              <span className="text-titulo-item font-semibold">{titulo}</span>
              <span className="text-apoio text-texto-secundario">{texto}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-3">
        <BotaoLink to="/entrar" larguraTotal>
          Entrar na minha conta
        </BotaoLink>
        <BotaoLink to="/cadastro" variante="secundario" larguraTotal>
          Criar minha conta
        </BotaoLink>
      </div>

      <LinksApoio />
    </div>
  );
}
