import { useEffect, useId, useState } from 'react';
import { Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { assignmentMenuItem, menuItems } from '../navigation';
import type { UserRole } from '../types';

const resultTypes = {
  order: { label: 'Захиалга', path: (id: string) => `/orders/${id}` },
  user: { label: 'Хэрэглэгч', path: (id: string) => `/users?user=${id}` },
  application: { label: 'Анкет', path: (id: string) => `/applications?application=${id}` },
  article: { label: 'Нийтлэл', path: (id: string) => `/articles/edit/${id}` },
  page: { label: 'Хуудас', path: (id: string) => `/pages/edit/${id}` },
};

interface SearchResult {
  kind: keyof typeof resultTypes;
  id: string;
  title: string;
  detail?: string;
}

interface SearchOption {
  path: string;
  title: string;
  label: string;
  detail?: string;
}

export const NavbarSearch = ({ role }: { role: UserRole }) => {
  const listId = useId();
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [lookup, setLookup] = useState<{ query: string; results: SearchResult[]; failed: boolean }>();
  const query = value.trim();
  const showResults = open && query.length >= 2;
  const searchRecords = role !== 'worker' && role !== 'household';
  const currentLookup = lookup?.query === query ? lookup : undefined;
  const loading = searchRecords && !currentLookup;

  useEffect(() => {
    if (!showResults || !searchRecords) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const results = await api.get<SearchResult[]>(`/api/search?${new URLSearchParams({ q: query })}`);
        if (current) setLookup({ query, results, failed: false });
      } catch {
        if (current) setLookup({ query, results: [], failed: true });
      }
    }, 250);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [query, showResults, searchRecords]);

  const sections = role === 'admin' ? [...menuItems.admin, assignmentMenuItem] : menuItems[role];
  const term = query.toLowerCase().replace(/\s+/g, ' ');
  const options: SearchOption[] = sections
    .filter(item => item.id !== 'blog' && item.label.toLowerCase().includes(term))
    .map(item => ({ path: item.path, title: item.label, label: 'Цэс' }));
  for (const result of currentLookup?.results ?? []) {
    const type = resultTypes[result.kind];
    options.push({ path: type.path(encodeURIComponent(result.id)), title: result.title, label: type.label, detail: result.detail });
  }
  const close = () => {
    setOpen(false);
    setActiveIndex(-1);
  };
  const clear = () => {
    setValue('');
    setLookup(undefined);
    close();
  };

  return (
    <div
      role="search"
      aria-label="Системийн хайлт"
      className="relative hidden lg:block"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <div className="group flex items-center gap-2 rounded-2xl border border-zinc-200/50 bg-zinc-100 px-4 py-2 transition-all focus-within:bg-white focus-within:ring-4 focus-within:ring-primary/5 dark:border-zinc-700 dark:bg-zinc-800 dark:focus-within:bg-zinc-700">
        <Search size={16} aria-hidden="true" className="text-zinc-400 transition-colors group-focus-within:text-primary dark:text-zinc-500" />
        <input
          type="search"
          role="combobox"
          aria-label="Хайх"
          aria-autocomplete="list"
          aria-expanded={showResults}
          aria-controls={showResults ? listId : undefined}
          aria-activedescendant={showResults && options[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          placeholder="Хайх..."
          autoComplete="off"
          maxLength={80}
          value={value}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={event => {
            if (event.target.value.trim() !== query) setLookup(undefined);
            setValue(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && showResults) {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              if (query.length < 2) return;
              event.preventDefault();
              setOpen(true);
              if (!options.length) return;
              const next = event.key === 'ArrowDown'
                ? (activeIndex + 1) % options.length
                : (activeIndex <= 0 ? options.length - 1 : activeIndex - 1);
              setActiveIndex(next);
              if (showResults) document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
            }
            if (event.key === 'Enter' && showResults) {
              const option = options[activeIndex] ?? options[0];
              if (!option) return;
              event.preventDefault();
              clear();
              navigate(option.path);
            }
          }}
          className="min-w-[200px] border-none bg-transparent text-xs font-bold text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-white dark:placeholder:text-zinc-500"
        />
      </div>
      {showResults && (
        <div className="absolute left-0 top-full z-[150] mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
          <div id={listId} role="listbox" aria-label="Хайлтын үр дүн" aria-busy={loading} className="custom-scrollbar max-h-[min(55vh,24rem)] overflow-y-auto">
            {options.map((option, index) => (
              <Link
                key={option.path}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                tabIndex={-1}
                to={option.path}
                onClick={clear}
                className="flex items-center justify-between gap-4 px-4 py-2.5 text-zinc-900 hover:bg-zinc-100 aria-selected:bg-zinc-100 dark:text-white dark:hover:bg-zinc-800 dark:aria-selected:bg-zinc-800"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{option.title}</span>
                  {option.detail && <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">{option.detail}</span>}
                </span>
                <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">{option.label}</span>
              </Link>
            ))}
          </div>
          {(loading || currentLookup?.failed || !options.length) && (
            <p role="status" className="px-4 py-3 text-sm text-zinc-500 dark:text-zinc-400">
              {loading ? 'Хайж байна…' : currentLookup?.failed ? 'Хайлт хийхэд алдаа гарлаа.' : 'Үр дүн олдсонгүй.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
