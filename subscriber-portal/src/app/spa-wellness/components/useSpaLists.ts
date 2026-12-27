import { useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';

/** Beberapa daftar pilihan sekaligus: { levels: 'therapist-levels' } -> lists.levels. Alamat kosong dilewati. */
export function useSpaLists<T extends Record<string, unknown[]>>(paths: { [K in keyof T]: string }, version = 0) {
  const key = JSON.stringify(paths);
  const [state, setState] = useState<{ lists: Partial<T>; error: string }>({ lists: {}, error: '' });

  useEffect(() => {
    let active = true;
    const wanted = Object.entries(JSON.parse(key) as Record<string, string>);
    Promise.all(wanted.map(([, path]) => path ? api.get<unknown[]>('/spa-wellness/' + path) : []))
      .then(found => { if (active) setState({ lists: Object.fromEntries(wanted.map(([name], i) => [name, found[i] || []])) as T, error: '' }); })
      .catch(e => { if (active) setState(s => ({ ...s, error: apiErrorMessage(e, 'Pilihan formulir tidak dapat dimuat.') })); });
    return () => { active = false; };
  }, [key, version]);

  const lists = Object.fromEntries(Object.keys(paths).map(name => [name, state.lists[name] || []])) as unknown as T;
  return { lists, error: state.error, ready: Object.keys(state.lists).length > 0 };
}

export const nameOf = (list: { id: string; name?: string; full_name?: string }[], id?: string | null) => {
  const found = list.find(x => x.id === id);
  return found?.full_name || found?.name || (id ? 'Data lama' : '-');
};

export const asOptions = (list: { id: string; name?: string; full_name?: string; is_active?: boolean }[]) =>
  list.map(x => ({ value: x.id, label: (x.full_name || x.name || '') + (x.is_active === false ? ' (nonaktif)' : '') }));
