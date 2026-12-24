import React from 'react';
import { usePath, navigate, parsePath } from './lib/router';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { Legal, type LegalKind } from './pages/Legal';
import { InfoPage, type InfoKind } from './pages/InfoPage';
import { Dashboard } from './pages/Dashboard';
import { SuperAdmin } from './pages/SuperAdmin';
import { Invitation } from './pages/Invitation';
import { MemoryWall } from './pages/MemoryWall';
import { CookieBanner } from './components/CookieBanner';
import { Button } from './components/ui';

export default function App() {
  const raw = usePath();
  const { parts, query } = parsePath(raw);

  // Public invitation: /d/:slug (also accepts /davetiye/:slug and root /:slug)
  if ((parts[0] === 'd' || parts[0] === 'davetiye') && parts[1]) {
    return (
      <Invitation
        slug={parts[1]}
        guestName={decodeGuest(query.get('misafir'))}
        openWall={query.get('qr') === 'wall'}
        introSlug={query.get('intro')}
      />
    );
  }

  if (parts[0] === 'ani-duvari' && parts[1]) {
    return <MemoryWall slug={parts[1]} guestName={decodeGuest(query.get('misafir'))} />;
  }

  const legal: Record<string, LegalKind> = {
    kvkk: 'kvkk',
    'cerez-politikasi': 'cerez-politikasi',
    'gizlilik-politikasi': 'gizlilik-politikasi',
    'kullanim-kosullari': 'kullanim-kosullari',
  };

  const info: Record<string, InfoKind> = {
    hakkimizda: 'hakkimizda',
    iletisim: 'iletisim',
  };

  let page: React.ReactNode;
  if (parts.length === 0) page = <Landing />;
  else if (parts[0] === 'login') page = <Login />;
  else if (parts[0] === 'panel') page = <Dashboard />;
  else if (parts[0] === 'super-admin') page = <SuperAdmin />;
  else if (legal[parts[0]]) page = <Legal kind={legal[parts[0]]} />;
  else if (info[parts[0]]) page = <InfoPage kind={info[parts[0]]} />;
  else if (parts.length === 1)
    page = (
      <Invitation
        slug={parts[0]}
        guestName={decodeGuest(query.get('misafir'))}
        openWall={query.get('qr') === 'wall'}
        introSlug={query.get('intro')}
      />
    );
  else
    page = (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center">
        <p className="font-display text-4xl font-light text-ink">404</p>
        <p className="mt-2 text-sm text-ink-soft">Aradığınız sayfa bulunamadı.</p>
        <Button className="mt-5" onClick={() => navigate('/')}>Ana sayfa</Button>
      </div>
    );

  return (
    <>
      {page}
      <CookieBanner />
    </>
  );
}

/** Turns "Ahmet-Bey" into "Ahmet Bey" without trusting any markup. */
function decodeGuest(value: string | null): string {
  if (!value) return '';
  return decodeURIComponent(value).replace(/[-_+]+/g, ' ').replace(/[<>"'`]/g, '').slice(0, 80).trim();
}
