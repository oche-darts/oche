import { useEffect, useState } from 'react';
import { Start } from './screens/Start';
import { Spel } from './screens/Spel';
import { Proef } from './proef/Proef';

function huidigeRoute() {
  return window.location.hash.replace(/^#\/?/, '') || 'start';
}

export function App() {
  const [route, setRoute] = useState(huidigeRoute);
  useEffect(() => {
    const opWijziging = () => setRoute(huidigeRoute());
    window.addEventListener('hashchange', opWijziging);
    return () => window.removeEventListener('hashchange', opWijziging);
  }, []);

  if (route === 'spel') return <Spel />;
  if (route === 'proef') return <Proef />;
  return <Start />;
}
