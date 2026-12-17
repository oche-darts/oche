import { SpelersKiezen } from './SpelersKiezen';
import { Spelkeuze } from './Spelkeuze';
import { X01Instellen } from './X01Instellen';

/** Nieuw spel in drie schermen: spelkeuze, spelers kiezen en X01 instellen. */
export function Nieuw({ stap }: { stap?: string }) {
  if (stap === 'spelers') return <SpelersKiezen />;
  if (stap === 'x01') return <X01Instellen />;
  return <Spelkeuze />;
}
