// Sneltoetsen (ontwerp Instellingenscherm 4): alleen lezen, alleen op de laptop. Alleen toetsen die nu werken staan erbij.
const TOETSEN: [string, string][] = [
  ['Numpad 0–9', 'Cijfers van het totaal'],
  ['Enter', 'Beurt bevestigen; slaat de omroep over'],
  ['Backspace of −', 'Laatste cijfer wissen; op een leeg veld: beurt terugzetten'],
  ['Ctrl+Y', 'Teruggezette beurt opnieuw doen'],
  ['Klik op een beurt', 'Die beurt bewerken'],
  ['M', 'Caller aan of uit'],
  ['P of Esc', 'Pauzemenu'],
  ['F of F11', 'Volledig scherm'],
  ['?', 'Deze lijst tonen tijdens het spel'],
  ['Ctrl+B', 'Bug melden'],
];

export function Sneltoetsen() {
  return (
    <>
      <p className="inst-uitleg">Alle bediening kan met het numpad; de letters staan op het gewone toetsenbord.</p>
      <div className="inst-toetsen">
        {TOETSEN.map(([toets, wat]) => (
          <div key={toets} className="inst-toets">
            <kbd className="kop">{toets}</kbd>
            <span>{wat}</span>
          </div>
        ))}
      </div>
      <p className="inst-uitleg">Tijdens een spel toont de toets ? dezelfde lijst. Toetsen voor statistieken, beurtgeschiedenis en revanche komen met die schermen.</p>
    </>
  );
}
