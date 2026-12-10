import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({title, close, children, error, closeDisabled = false}: {title:string; close():void; children:ReactNode; error?:string; closeDisabled?:boolean}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="studio-modal" aria-label={title} onCancel={event => {event.preventDefault(); if (!closeDisabled) close();}}>
    <header><strong>{title}</strong><button aria-label={'Close ' + title} disabled={closeDisabled} onClick={close}><X size={15}/></button></header>
    <div className="modal-content">{error && <p role="alert" className="modal-error">{error}</p>}{children}</div>
  </dialog>;
}
