import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getFileUrl } from '../../api';

type Language = 'mn' | 'en';
type PreviewContent = {
  title: string;
  subtitle: string;
  content: string;
  englishTitle: string;
  englishSubtitle: string;
  englishContent: string;
  thumbnailUrl: string;
};

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function previewDocument(article: PreviewContent, language: Language) {
  const english = language === 'en';
  const title = (english && article.englishTitle) || article.title;
  const subtitle = (english && article.englishSubtitle) || article.subtitle;
  const content = (english && article.englishContent) || article.content;
  const image = article.thumbnailUrl ? getFileUrl(article.thumbnailUrl) : '';

  return `<!doctype html>
    <html lang="${language}"><head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <meta name="referrer" content="no-referrer">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
      <style>
        body { margin: 0; background: #fff; color: #18181b; font: 1rem/1.65 system-ui, sans-serif; }
        main { max-width: 46rem; margin: auto; padding: clamp(1rem, 4vw, 3rem); overflow-wrap: anywhere; }
        h1 { font-size: clamp(1.75rem, 5vw, 2.6rem); line-height: 1.15; margin: 0 0 .75rem; }
        header p { color: #52525b; font-size: 1.15rem; }
        img, video { max-width: 100%; height: auto; }
        .cover { display: block; margin: 1.5rem 0; border-radius: .75rem; }
        figure { max-width: 100%; margin: 1.5rem 0; overflow: auto; }
        table { border-collapse: collapse; max-width: 100%; }
        td, th { padding: .35rem .6rem; border: 1px solid #d4d4d8; }
      </style>
    </head><body><main>
      <header><h1>${escapeHtml(title || (english ? 'Untitled' : 'Гарчиггүй'))}</h1>${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}</header>
      ${image ? `<img class="cover" src="${escapeHtml(image)}" alt="">` : ''}
      <article>${content || `<p>${english ? 'No content yet.' : 'Агуулга оруулаагүй байна.'}</p>`}</article>
    </main></body></html>`;
}

export function ArticlePreview({ article, initialLanguage, onClose }: {
  article: PreviewContent;
  initialLanguage: Language;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [language, setLanguage] = useState(initialLanguage);

  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="article-preview-heading"
      className="m-auto w-[calc(100%-1.5rem)] max-w-4xl overflow-hidden rounded-2xl bg-white text-zinc-900 shadow-2xl backdrop:bg-zinc-950/60 dark:bg-zinc-900 dark:text-white"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 p-4 dark:border-zinc-800">
        <h2 id="article-preview-heading" className="text-lg font-bold">Урьдчилж харах</h2>
        <div className="flex items-center gap-2">
          {(['mn', 'en'] as const).map(option => (
            <button
              key={option}
              type="button"
              aria-pressed={language === option}
              onClick={() => setLanguage(option)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-zinc-600 aria-pressed:bg-primary/10 aria-pressed:text-primary dark:text-zinc-300"
            >{option === 'mn' ? 'Монгол' : 'English'}</button>
          ))}
          <button type="button" aria-label="Урьдчилж харахыг хаах" onClick={() => dialog.current?.close()} className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </header>
      <iframe title="Нийтлэлийн харагдац" sandbox="" srcDoc={previewDocument(article, language)} className="block h-[70dvh] w-full bg-white" />
    </dialog>
  );
}
