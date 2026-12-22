import { useEffect, useRef, useState, type ReactNode } from 'react';

const CONFIRM_WINDOW_MS = 4_000;

export const ConfirmButton = ({
  label,
  confirmLabel,
  onConfirm,
  className = 'pill quiet small',
  title,
}: {
  label: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  className?: string;
  title?: string;
}) => {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      className={`${className} confirm-button${armed ? ' is-armed' : ''}`}
      // The longer of its two texts sets its width, so that nothing beside it moves.
      data-other={typeof label === 'string' && label.length > 2 ? (armed ? label : confirmLabel) : undefined}
      title={title}
      // A lone « ? » says nothing to someone who hears it.
      aria-label={armed && /\p{L}/u.test(confirmLabel) ? confirmLabel : title}
      onClick={(event) => {
        // The second half of a double click isn't a yes.
        if (armed && event.detail > 1) return;
        window.clearTimeout(timer.current);
        if (armed) {
          setArmed(false);
          onConfirm();
          return;
        }
        setArmed(true);
        timer.current = window.setTimeout(() => setArmed(false), CONFIRM_WINDOW_MS);
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
};
