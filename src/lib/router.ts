import { useEffect, useState } from 'react';

const EVENT = 'ps:navigate';

export function navigate(path: string): void {
  if (window.location.pathname + window.location.search === path) return;
  window.history.pushState({}, '', path);
  window.dispatchEvent(new Event(EVENT));
  window.scrollTo(0, 0);
}

export function usePath(): string {
  const [path, setPath] = useState(window.location.pathname + window.location.search);
  useEffect(() => {
    const onChange = () => setPath(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onChange);
    window.addEventListener(EVENT, onChange);
    return () => {
      window.removeEventListener('popstate', onChange);
      window.removeEventListener(EVENT, onChange);
    };
  }, []);
  return path;
}

/** Splits "/d/ayse-umut?misafir=Ahmet" into route parts without a router lib. */
export function parsePath(path: string) {
  const [pathname, search] = path.split('?');
  const parts = pathname.split('/').filter(Boolean);
  return { parts, query: new URLSearchParams(search || '') };
}
