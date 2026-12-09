import { useEffect, useRef, useState } from 'react';
import { CircleCheck, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { useConexao } from '@/contexts/ConexaoContext';
import { cx } from '@/utils/classes';

/** Faixa de conexão (DESIGN_SYSTEM seção 11). Nada aparece quando está tudo normal. */
export function IndicadorConexao({ variante = 'app' }: { variante?: 'app' | 'admin' }) {
  const { estado } = useConexao();
  const anterior = useRef(estado);
  const [voltou, setVoltou] = useState(false);

  useEffect(() => {
    if (anterior.current === 'offline' && estado === 'online') {
      setVoltou(true);
      const t = setTimeout(() => setVoltou(false), 4000);
      anterior.current = estado;
      return () => clearTimeout(t);
    }
    anterior.current = estado;
  }, [estado]);

  const classe = cx('flex items-center gap-3 border-b px-4 py-2.5', variante === 'app' ? 'text-apoio' : 'text-admin-corpo');

  return (
    <div role="status" aria-live="polite">
      {estado === 'offline' ? (
        <p className={cx(classe, 'border-atencao bg-card')}>
          <WifiOff aria-hidden size={20} className="shrink-0 text-atencao" />
          <span>
            <strong className="font-semibold">Você está sem internet.</strong>{' '}
            {variante === 'app' ? (
              <>
                O que foi baixado continua disponível.{' '}
                <Link to="/app/sem-internet" className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
                  Ver o que funciona sem internet
                </Link>
              </>
            ) : (
              'Os dados mostrados são os guardados neste aparelho e podem não estar atualizados.'
            )}
          </span>
        </p>
      ) : voltou ? (
        <p className={cx(classe, 'border-sucesso bg-card')}>
          <CircleCheck aria-hidden size={20} className="shrink-0 text-sucesso" />
          Conexão restabelecida.
        </p>
      ) : null}
    </div>
  );
}
