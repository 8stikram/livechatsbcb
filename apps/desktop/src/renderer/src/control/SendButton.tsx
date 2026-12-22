import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconCheck, IconPlay } from './icons';

const SENT_SHOWN_MS = 2_000;

// Sends once per press: it waits for the answer, says it left, then is ready again.
export const SendButton = ({ disabled = false, title, onSend, children }: { disabled?: boolean; title?: string; onSend: () => Promise<boolean>; children: ReactNode }) => {
  const [step, setStep] = useState<'idle' | 'sending' | 'sent'>('idle');
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const press = async () => {
    if (busy.current) return;
    busy.current = true;
    setStep('sending');
    const sent = await onSend().catch(() => false);
    setStep(sent ? 'sent' : 'idle');
    const free = () => {
      busy.current = false;
      setStep('idle');
    };
    if (sent) timer.current = window.setTimeout(free, SENT_SHOWN_MS);
    else free();
  };

  return (
    <button type="button" className="pill secondary small" disabled={disabled || step !== 'idle'} title={title} onClick={() => void press()}>
      {step === 'sent' ? <IconCheck size={16} /> : <IconPlay size={16} />}
      {step === 'sent' ? 'Envoyé' : children}
    </button>
  );
};
