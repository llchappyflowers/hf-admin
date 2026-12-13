import { useEffect, useMemo, useState } from 'react';
import type { ComponentProps } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import type CustomEditor from '../../ckeditor5/src/ckeditor';
import { useFileManager } from '../context/FileManagerContext';

type EditorConstructor = typeof CustomEditor;

declare global {
  interface Window {
    ClassicEditor?: EditorConstructor;
  }
}

let editorRequest: Promise<EditorConstructor> | undefined;

function loadEditor(): Promise<EditorConstructor> {
  if (window.ClassicEditor) return Promise.resolve(window.ClassicEditor);

  editorRequest ??= new Promise<EditorConstructor>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${import.meta.env.BASE_URL}ckeditor.js`;
    script.async = true;

    const fail = () => {
      script.remove();
      reject(new Error('CKEditor failed to load'));
    };

    script.addEventListener('load', () => {
      if (window.ClassicEditor) resolve(window.ClassicEditor);
      else fail();
    }, { once: true });
    script.addEventListener('error', fail, { once: true });
    document.head.append(script);
  }).catch(error => {
    editorRequest = undefined;
    throw error;
  });

  return editorRequest;
}

export function RichTextEditor({ data, onChange, disabled }: {
  data: string;
  onChange: (data: string) => void;
  disabled?: boolean;
}) {
  const { openFileManager } = useFileManager();
  const config = useMemo(() => ({ fileManagerOpen: openFileManager }), [openFileManager]);
  const [editor, setEditor] = useState(() => window.ClassicEditor);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (editor) return;
    let current = true;
    void loadEditor().then(loaded => {
      if (current) setEditor(() => loaded);
    }).catch(() => {
      if (current) setFailed(true);
    });
    return () => { current = false; };
  }, [editor, attempt]);

  if (failed) {
    return (
      <div className="p-4 text-sm text-zinc-700 dark:text-zinc-200">
        <p role="alert">Агуулга засварлагчийг ачаалж чадсангүй.</p>
        <button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }} className="mt-2 rounded-lg border border-zinc-200 px-3 py-2 font-bold dark:border-zinc-700">
          Дахин оролдох
        </button>
      </div>
    );
  }

  if (!editor) return <p role="status" className="min-h-24 p-4 text-sm text-zinc-600 dark:text-zinc-300">Агуулга засварлагчийг ачаалж байна…</p>;

  // The React adapter's declarations target a newer release than the bundled ClassicEditor.
  return (
    <CKEditor
      editor={editor as unknown as ComponentProps<typeof CKEditor>['editor']}
      config={config as ComponentProps<typeof CKEditor>['config']}
      data={data}
      disabled={disabled}
      onChange={(_event, instance) => onChange(instance.getData())}
      onError={(error, { willEditorRestart }) => {
        if (!willEditorRestart) {
          console.error('CKEditor failed to initialize:', error);
          setFailed(true);
        }
      }}
    />
  );
}
