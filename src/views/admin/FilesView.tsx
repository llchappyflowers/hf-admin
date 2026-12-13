import { FileManagerGrid } from '../../components/FileManagerGrid';

export const FilesView = () => (
  <div className="flex h-[calc(100dvh-8rem)] min-h-96 flex-col gap-4">
    <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">Файл менежер</h1>
    <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
      <FileManagerGrid />
    </div>
  </div>
);
