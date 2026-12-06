/** SOMENTE DESENVOLVIMENTO. Perfis e senha de demonstração na tela Entrar. */
import { SENHA_DEMONSTRACAO } from '@/services/demonstracao';
import { SeletorPerfilDemo } from './SeletorPerfilDemo';

export function AcessoDemonstracao({ destino }: { destino?: string }) {
  return (
    <details className="mt-8 rounded-grande border border-dashed border-borda-controle p-4">
      <summary className="cursor-pointer font-semibold foco-visivel rounded-pequeno toque-minimo flex items-center">Acesso de demonstração (somente desenvolvimento)</summary>
      <div className="mt-4 flex flex-col gap-4">
        <p className="text-apoio text-texto-secundario">
          Perfis fixos entram com o e-mail do perfil e a senha <strong className="text-texto">{SENHA_DEMONSTRACAO}</strong>. Ex.: maria.aparecida.souza@exemplo.invalid. Ou toque em um perfil:
        </p>
        <SeletorPerfilDemo destino={destino} />
      </div>
    </details>
  );
}
