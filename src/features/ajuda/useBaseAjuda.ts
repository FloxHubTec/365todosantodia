import { useLocation } from 'react-router';

/** A Ajuda existe dentro do app (/app/ajuda, com a barra de navegação) e fora dele (/ajuda). */
export function useBaseAjuda() {
  return useLocation().pathname.startsWith('/app/') ? '/app/ajuda' : '/ajuda';
}
