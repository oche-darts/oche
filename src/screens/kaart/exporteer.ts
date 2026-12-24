// Kaart opslaan als PNG of PDF, of delen (ontwerp 14, keuzescherm).
import { toPng } from 'html-to-image';
import { FORMATEN, type Formaat } from '../../kern/kaart';

/** Hoeveel keer de basisbreedte van 540 px: story 1080 × 1920, post 1080 × 1350, A4 ruim 1620 px breed. */
const VERGROTING: Record<Formaat, number> = { story: 2, post: 2, vierkant: 2, a4: 3 };

export async function maakPng(knoop: HTMLElement, formaat: Formaat): Promise<string> {
  const f = FORMATEN[formaat];
  // De letters moeten geladen zijn voordat er een afbeelding van wordt gemaakt.
  await document.fonts.ready;
  return toPng(knoop, { pixelRatio: VERGROTING[formaat], width: f.w, height: f.h, cacheBust: true, style: { transform: 'none', margin: '0' } });
}

export function bestandsnaam(naam: string, formaat: Formaat, extensie: 'png' | 'pdf'): string {
  const schoon = naam.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kaart';
  return `oche-${schoon}-${formaat}.${extensie}`;
}

function download(href: string, naam: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = naam;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function bewaarPng(knoop: HTMLElement, formaat: Formaat, naam: string): Promise<void> {
  download(await maakPng(knoop, formaat), bestandsnaam(naam, formaat, 'png'));
}

/** PDF in de verhouding van de kaart: A4 staand voor het A4-formaat, anders 210 mm breed. */
export async function bewaarPdf(knoop: HTMLElement, formaat: Formaat, naam: string): Promise<void> {
  const [{ jsPDF }, png] = await Promise.all([import('jspdf'), maakPng(knoop, formaat)]);
  const f = FORMATEN[formaat];
  const breed = 210;
  const hoog = formaat === 'a4' ? 297 : (breed * f.h) / f.w;
  const pdf = new jsPDF({ unit: 'mm', format: [breed, hoog], orientation: hoog > breed ? 'portrait' : 'landscape' });
  pdf.addImage(png, 'PNG', 0, 0, breed, hoog);
  pdf.save(bestandsnaam(naam, formaat, 'pdf'));
}

/** Delen via het deelmenu van het apparaat; zonder dat valt het terug op opslaan. Geeft true als er gedeeld is. */
export async function deel(knoop: HTMLElement, formaat: Formaat, naam: string, tekst: string): Promise<boolean> {
  const png = await maakPng(knoop, formaat);
  const blob = await (await fetch(png)).blob();
  const bestand = new File([blob], bestandsnaam(naam, formaat, 'png'), { type: 'image/png' });
  if (navigator.canShare?.({ files: [bestand] })) {
    try {
      await navigator.share({ files: [bestand], text: tekst });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  download(png, bestand.name);
  return false;
}
