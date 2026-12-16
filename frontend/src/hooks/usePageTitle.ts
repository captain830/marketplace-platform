import { useEffect } from 'react';

export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} · Marketplace` : 'Marketplace';
    return () => {
      document.title = prev;
    };
  }, [title]);
}