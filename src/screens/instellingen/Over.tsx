import { VERSIE } from '../../version';
import { WIJZIGINGSLOG } from '../../wijzigingslog';

export function OverOche() {
  return (
    <>
      <p className="inst-uitleg">
        Versie <strong>{VERSIE}</strong>
      </p>
      {WIJZIGINGSLOG.map((v) => (
        <details key={v.versie} open={v.versie === VERSIE} className="inst-versie">
          <summary>
            {v.versie} · {new Date(v.datum).toLocaleDateString('nl-NL', { dateStyle: 'long' })}
          </summary>
          {(['nieuw', 'verbeterd', 'opgelost'] as const).map(
            (k) =>
              v[k].length > 0 && (
                <div key={k}>
                  <p className="kop gedempt">{k === 'nieuw' ? 'Nieuw' : k === 'verbeterd' ? 'Verbeterd' : 'Opgelost'}</p>
                  <ul className="lijst">
                    {v[k].map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              ),
          )}
        </details>
      ))}
    </>
  );
}
