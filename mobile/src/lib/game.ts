import { useEffect, useState } from 'react';
import { api } from './api';
import { useLocale, type Locale } from './i18n';

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Retire les accents pour la mécanique de jeu (lettres A-Z)
export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function contentPath(path:string, locale:Locale){
  if (!/^\/(?:bible-words|bible-characters|verses|quiz-questions)(?:\?|$)/.test(path)) return path;
  return path+(path.includes('?')?'&':'?')+'lang='+locale;
}

export function useFetch<T>(path: string | null) {
  const locale=useLocale();
  const requestPath=path?contentPath(path,locale):null;
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!requestPath) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    api.get<T>(requestPath)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [requestPath]);

  return { data, loading, error };
}
