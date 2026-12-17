import type { ReactNode } from 'react';

/** Eén instelling: titel en uitleg links, de bediening rechts of eronder. */
export function Rij({ titel, uitleg, children, onder }: { titel: string; uitleg?: ReactNode; children?: ReactNode; onder?: ReactNode }) {
  return (
    <div className="inst-rij">
      <div className="inst-rij-kop">
        <div className="inst-rij-tekst">
          <b>{titel}</b>
          {uitleg && <span className="inst-rij-uitleg">{uitleg}</span>}
        </div>
        {children}
      </div>
      {onder}
    </div>
  );
}

export function Schakelaar({ aan, zet, label }: { aan: boolean; zet: (aan: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={aan} aria-label={label} className="schakelaar" onClick={() => zet(!aan)} />;
}

export function Keuze<T extends string>({ opties, waarde, zet, label }: { opties: { id: T; naam: string }[]; waarde: T | undefined; zet: (id: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {opties.map((o) => (
        <button key={o.id} type="button" aria-pressed={waarde === o.id} onClick={() => zet(o.id)}>
          {o.naam}
        </button>
      ))}
    </div>
  );
}
