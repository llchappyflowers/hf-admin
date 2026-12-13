import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FileJson, Languages, RefreshCw, Save, Search } from 'lucide-react';
import { api } from '../../api';

type Locale = 'mn' | 'en';
type MessageTree = Record<string, unknown>;
type FlatMessages = Record<string, string>;

interface TranslationResponse {
  mn: MessageTree;
  en: MessageTree;
}

const flattenMessages = (value: unknown, prefix = '', result: FlatMessages = {}) => {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    Object.entries(value as Record<string, unknown>).forEach(([key, child]) => {
      flattenMessages(child, prefix ? `${prefix}.${key}` : key, result);
    });
    return result;
  }

  result[prefix] = typeof value === 'string' ? value : String(value ?? '');
  return result;
};

const unflattenMessages = (messages: FlatMessages): MessageTree => {
  const result: MessageTree = {};

  Object.entries(messages).forEach(([path, value]) => {
    const keys = path.split('.');
    let cursor: MessageTree = result;

    keys.forEach((key, index) => {
      if (index === keys.length - 1) {
        cursor[key] = value;
        return;
      }

      if (!cursor[key] || typeof cursor[key] !== 'object' || Array.isArray(cursor[key])) {
        cursor[key] = {};
      }
      cursor = cursor[key] as MessageTree;
    });
  });

  return result;
};

export const TranslationsView = () => {
  const [translations, setTranslations] = useState<Record<Locale, FlatMessages>>({ mn: {}, en: {} });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchTranslations = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const data = await api.get<TranslationResponse>('/api/translations');
      setTranslations({
        mn: flattenMessages(data.mn),
        en: flattenMessages(data.en),
      });
    } catch (err: any) {
      setError(err.message || 'Орчуулгын файлууд уншихад алдаа гарлаа');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTranslations();
  }, []);

  const keys = useMemo(() => {
    const allKeys = Array.from(new Set([
      ...Object.keys(translations.mn),
      ...Object.keys(translations.en),
    ])).sort((a, b) => a.localeCompare(b));

    const needle = searchTerm.trim().toLowerCase();
    if (!needle) return allKeys;

    return allKeys.filter((key) =>
      key.toLowerCase().includes(needle) ||
      (translations.mn[key] || '').toLowerCase().includes(needle) ||
      (translations.en[key] || '').toLowerCase().includes(needle)
    );
  }, [translations, searchTerm]);

  const missingCount = useMemo(() => {
    const allKeys = new Set([...Object.keys(translations.mn), ...Object.keys(translations.en)]);
    let count = 0;
    allKeys.forEach((key) => {
      if (!translations.mn[key] || !translations.en[key]) count += 1;
    });
    return count;
  }, [translations]);

  const updateTranslation = (locale: Locale, key: string, value: string) => {
    setTranslations((current) => ({
      ...current,
      [locale]: {
        ...current[locale],
        [key]: value,
      },
    }));
    setSuccess(null);
  };

  const saveTranslations = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await Promise.all([
        api.put('/api/translations/mn', { messages: unflattenMessages(translations.mn) }),
        api.put('/api/translations/en', { messages: unflattenMessages(translations.en) }),
      ]);
      setSuccess('Орчуулгын файлууд амжилттай хадгалагдлаа');
    } catch (err: any) {
      setError(err.message || 'Орчуулга хадгалахад алдаа гарлаа');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-12 transition-colors">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary/10 dark:bg-primary/20 text-primary rounded-2xl flex items-center justify-center">
              <Languages size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight">Орчуулга</h1>
              <p className="text-zinc-500 dark:text-zinc-400 font-medium">
                `web/src/messages/mn.json` болон `en.json` файлуудын {keys.length} түлхүүр харагдаж байна
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={fetchTranslations}
            disabled={loading || saving}
            className="flex items-center justify-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 px-5 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            Шинэчлэх
          </button>
          <button
            onClick={saveTranslations}
            disabled={loading || saving}
            className="flex items-center justify-center gap-2 bg-zinc-900 dark:bg-primary text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-800 dark:hover:bg-primary-hover transition-all shadow-xl shadow-zinc-900/10 dark:shadow-primary/20 disabled:opacity-60"
          >
            <Save size={17} />
            {saving ? 'Хадгалж байна' : 'Хадгалах'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-5">
          <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-2">Нийт түлхүүр</p>
          <p className="text-2xl font-black text-zinc-900 dark:text-white">{new Set([...Object.keys(translations.mn), ...Object.keys(translations.en)]).size}</p>
        </div>
        <div className="bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-5">
          <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-2">Дутуу орчуулга</p>
          <p className={`text-2xl font-black ${missingCount ? 'text-amber-500' : 'text-emerald-500'}`}>{missingCount}</p>
        </div>
        <div className="relative group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-300 dark:text-zinc-600 group-focus-within:text-primary transition-colors" size={20} />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full h-full min-h-[86px] bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl pl-14 pr-5 font-bold text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-4 focus:ring-primary/5 transition-all outline-none"
            placeholder="Түлхүүр эсвэл текстээр хайх..."
          />
        </div>
      </div>

      {(error || success) && (
        <div className={`flex items-center gap-3 rounded-2xl border p-4 font-bold text-sm ${
          error
            ? 'border-red-100 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400'
            : 'border-emerald-100 dark:border-emerald-900/30 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-600 dark:text-emerald-400'
        }`}>
          {error ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          <span>{error || success}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm">
        <div className="grid grid-cols-[minmax(220px,0.8fr)_minmax(260px,1fr)_minmax(260px,1fr)] gap-0 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500 min-w-[900px]">
          <div>Түлхүүр</div>
          <div>Монгол</div>
          <div>English</div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-zinc-400 font-black uppercase tracking-widest text-xs">
              <RefreshCw size={20} className="animate-spin" />
              Ачаалж байна
            </div>
          ) : keys.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-zinc-400">
              <FileJson size={34} />
              <p className="font-black text-sm">Илэрц олдсонгүй</p>
            </div>
          ) : (
            <div className="min-w-[900px] divide-y divide-zinc-100 dark:divide-zinc-800">
              {keys.map((key) => (
                <div key={key} className="grid grid-cols-[minmax(220px,0.8fr)_minmax(260px,1fr)_minmax(260px,1fr)] gap-0 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/20 transition-colors">
                  <div className="px-5 py-4 border-r border-zinc-100 dark:border-zinc-800">
                    <code className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 whitespace-pre-wrap break-words">{key}</code>
                  </div>
                  {(['mn', 'en'] as Locale[]).map((locale) => (
                    <div key={locale} className="p-3 border-r last:border-r-0 border-zinc-100 dark:border-zinc-800">
                      <textarea
                        value={translations[locale][key] || ''}
                        onChange={(event) => updateTranslation(locale, key, event.target.value)}
                        rows={2}
                        className={`w-full resize-y rounded-2xl border-none p-3 text-sm font-semibold text-zinc-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/5 transition-all ${
                          translations[locale][key]
                            ? 'bg-zinc-50 dark:bg-zinc-800/70'
                            : 'bg-amber-50 dark:bg-amber-900/10 placeholder:text-amber-400'
                        }`}
                        placeholder={`${locale.toUpperCase()} орчуулга дутуу`}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
