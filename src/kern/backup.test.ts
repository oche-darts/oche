import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { OcheDb } from './db';
import { bestandsnaam, controleerBackup, herinneringNodig, maakBackupInhoud, teVerwijderen, zetTerug } from './backup';
import { maakTestgegevens } from './testdata';

describe('back-up', () => {
  it('maakt een back-up en zet die volledig terug', async () => {
    const bron = new OcheDb('bron-' + Math.random());
    await maakTestgegevens(bron);
    await bron.instellingen.put({ sleutel: 'x', waarde: 1 });
    await bron.cache.put({ sleutel: 'c', waarde: 1, berekendOp: '' });
    const tekst = JSON.stringify(await maakBackupInhoud(bron, 'v.test', 'test'));

    const controle = controleerBackup(tekst);
    expect(controle.geldig).toBe(true);
    expect(controle.samenvatting?.legs).toBe(500);
    expect(controle.inhoud?.tabellen).not.toHaveProperty('cache');

    const doel = new OcheDb('doel-' + Math.random());
    await doel.spelers.add({ id: 'weg', naam: 'Weg', status: 'actief', aangemaaktOp: '' });
    await zetTerug(doel, controle.inhoud!);
    expect(await doel.spelers.get('weg')).toBeUndefined();
    expect(await doel.beurten.count()).toBe(await bron.beurten.count());
    expect(await doel.instellingen.get('x')).toEqual({ sleutel: 'x', waarde: 1 });
  });

  it('weigert bestanden die geen back-up van Oche zijn', () => {
    expect(controleerBackup('geen json').geldig).toBe(false);
    expect(controleerBackup('{"app":"Iets"}').geldig).toBe(false);
    expect(controleerBackup('{"app":"Oche","datamodelVersie":99,"tabellen":{}}').fout).toMatch(/nieuwere versie/);
    expect(controleerBackup('{"app":"Oche","datamodelVersie":1,"tabellen":{"spelers":5}}').geldig).toBe(false);
  });

  it('geeft bestandsnamen met datum en tijd', () => {
    const d = new Date(2026, 11, 13, 21, 30);
    expect(bestandsnaam('automatisch', d, 'echt')).toBe('oche-backup-2026-12-13-2130.json');
    expect(bestandsnaam('handmatig', d, 'echt')).toBe('oche-backup-handmatig-2026-12-13-2130.json');
    expect(bestandsnaam('automatisch', d, 'test')).toBe('oche-test-backup-2026-12-13-2130.json');
  });

  it('houdt 30 automatische back-ups plus de laatste van elke maand, 12 maanden lang', () => {
    const namen: string[] = [];
    // Elke dag één automatische back-up, 400 dagen terug.
    const nu = new Date(2026, 11, 16, 12, 0);
    for (let i = 0; i < 400; i++) namen.push(bestandsnaam('automatisch', new Date(nu.getTime() - i * 86400000), 'echt'));
    namen.push('oche-backup-handmatig-2025-01-01-1200.json', 'oche-test-backup-2026-01-01-1200.json', 'iets-anders.txt');

    const weg = new Set(teVerwijderen(namen, nu, 'echt'));
    const blijft = namen.filter((n) => !weg.has(n));
    // 30 nieuwste blijven
    for (let i = 0; i < 30; i++) expect(weg.has(namen[i])).toBe(false);
    // handmatige, test- en vreemde bestanden worden nooit aangeraakt
    expect(weg.has('oche-backup-handmatig-2025-01-01-1200.json')).toBe(false);
    expect(weg.has('oche-test-backup-2026-01-01-1200.json')).toBe(false);
    expect(weg.has('iets-anders.txt')).toBe(false);
    // per maand in de laatste 12 maanden precies één (naast de 30 nieuwste)
    const auto = blijft.filter((n) => /^oche-backup-\d/.test(n));
    const maanden = new Set(auto.map((n) => n.slice(12, 19)));
    expect(maanden.size).toBe(12);
    expect(auto.length).toBeLessThanOrEqual(30 + 12);
    // niets ouder dan 12 maanden
    expect(auto.every((n) => n.slice(12, 19) >= '2026-01')).toBe(true);
  });

  it('herinnert na 7 dagen zonder back-up, alleen als er gegevens zijn', () => {
    const nu = new Date('2026-12-16T12:00:00Z');
    expect(herinneringNodig(undefined, nu, false)).toBe(false);
    expect(herinneringNodig(undefined, nu, true)).toBe(true);
    expect(herinneringNodig('2026-12-10T12:00:00Z', nu, true)).toBe(false);
    expect(herinneringNodig('2026-12-08T12:00:00Z', nu, true)).toBe(true);
  });
});
