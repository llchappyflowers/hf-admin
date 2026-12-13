import React, { createContext, useContext, useState, ReactNode, useCallback, useRef } from 'react';
import { api } from '../api';

export interface FileItem {
  name: string;
  path: string;
  type: 'file' | 'folder';
  mimeType?: string;
  itemCount?: number;
  url: string;
  size: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UploadFileResult {
  name: string;
  path?: string;
  url?: string;
  size: number;
  status: 'uploaded' | 'failed';
  error?: string;
}

interface FileManagerOptions {
  onSelect?: (url: string) => void;
  acceptedTypes?: 'all' | 'image';
}

interface FileManagerContextType {
  isOpen: boolean;
  openFileManager: (options?: FileManagerOptions) => void;
  closeFileManager: () => void;
  files: FileItem[];
  currentFolder: string;
  setCurrentFolder: (folder: string) => void;
  loading: boolean;
  error: string | null;
  fetchFiles: (folder?: string) => Promise<void>;
  uploadFiles: (files: FileList | File[], folder?: string, onProgress?: (percent: number) => void) => Promise<UploadFileResult[]>;
  createFolder: (name: string, parent?: string) => Promise<void>;
  renameFolder: (folderPath: string, newName: string) => Promise<void>;
  deleteFolder: (folderPath: string) => Promise<void>;
  deleteFile: (filename: string) => Promise<void>;
  onSelectCallback?: (url: string) => void;
  acceptedTypes?: 'all' | 'image';
}

const FileManagerContext = createContext<FileManagerContextType | null>(null);

export const useFileManager = () => {
  const ctx = useContext(FileManagerContext);
  if (!ctx) throw new Error('useFileManager must be used within FileManagerProvider');
  return ctx;
};

export const FileManagerProvider = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [onSelectCallback, setOnSelectCallback] = useState<((url: string) => void) | undefined>(undefined);
  const [acceptedTypes, setAcceptedTypes] = useState<'all' | 'image'>('all');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [currentFolder, updateCurrentFolder] = useState('');
  const activeFolder = useRef('');
  const latestRequest = useRef(0);
  const listingRevision = useRef(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setCurrentFolder = useCallback((folder: string) => {
    if (activeFolder.current === folder) return;
    activeFolder.current = folder;
    latestRequest.current++;
    updateCurrentFolder(folder);
    setFiles([]);
    setError(null);
    setLoading(true);
  }, []);

  const fetchFiles = useCallback(async (folder = activeFolder.current) => {
    if (activeFolder.current !== folder) return;
    const request = ++latestRequest.current;
    const query = new URLSearchParams({ folder, revision: String(listingRevision.current) });
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<FileItem[]>(`/api/files?${query}`);
      if (request === latestRequest.current) setFiles(data);
    } catch (err: any) {
      if (request === latestRequest.current) setError(err.message || 'Файлууд татахад алдаа гарлаа');
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, []);

  const refreshAfterWrite = (folder: string) => {
    // A refresh must not reuse an in-flight GET started before this write.
    listingRevision.current++;
    const visible = activeFolder.current;
    const parent = folder.split('/').slice(0, -1).join('/');
    if (folder === visible || parent === visible) return fetchFiles(visible);
  };

  const openFileManager = useCallback((options?: FileManagerOptions) => {
    setOnSelectCallback(() => options?.onSelect);
    setAcceptedTypes(options?.acceptedTypes || 'all');
    setCurrentFolder('');
    setIsOpen(true);
  }, [setCurrentFolder]);

  const closeFileManager = useCallback(() => {
    setIsOpen(false);
    setOnSelectCallback(undefined);
    setAcceptedTypes('all');
  }, []);

  const uploadFiles = async (fileList: FileList | File[], folder = currentFolder, onProgress?: (percent: number) => void) => {
    const formData = new FormData();
    const filesArray = Array.from(fileList);
    formData.append('folder', folder);
    filesArray.forEach(file => {
      formData.append('files', file);
    });

    try {
      if (folder === activeFolder.current) setError(null);
      const results = await api.upload<UploadFileResult[]>('/api/files/upload', formData, 'POST', onProgress);
      await refreshAfterWrite(folder);
      return results;
    } catch (err: any) {
      if (folder === activeFolder.current) setError(err.message || 'Файл хуулахад алдаа гарлаа');
      throw err;
    }
  };

  const createFolder = async (name: string, parent = '') => {
    try {
      setError(null);
      await api.post('/api/files/folders', { name, parent });
      await refreshAfterWrite(parent);
    } catch (err: any) {
      if (parent === activeFolder.current) setError(err.message || 'Хавтас үүсгэж чадсангүй');
      throw err;
    }
  };

  const renameFolder = async (folderPath: string, newName: string) => {
    try {
      setError(null);
      await api.patch('/api/files/folders', { path: folderPath, newName });
      await refreshAfterWrite(currentFolder);
    } catch (err: any) {
      if (currentFolder === activeFolder.current) setError(err.message || 'Хавтасны нэр өөрчилж чадсангүй');
      throw err;
    }
  };

  const deleteFolder = async (folderPath: string) => {
    try {
      setError(null);
      await api.delete(`/api/files/folders?${new URLSearchParams({ path: folderPath })}`);
      await refreshAfterWrite(currentFolder);
    } catch (err: any) {
      if (currentFolder === activeFolder.current) setError(err.message || 'Хавтас устгаж чадсангүй');
      throw err;
    }
  };

  const deleteFile = async (filename: string) => {
    try {
      setError(null);
      await api.delete(`/api/files/${filename.split('/').map(encodeURIComponent).join('/')}`);
      await refreshAfterWrite(currentFolder);
    } catch (err: any) {
      if (currentFolder === activeFolder.current) setError(err.message || 'Файл устгахад алдаа гарлаа');
      throw err;
    }
  };

  const value: FileManagerContextType = {
    isOpen,
    openFileManager,
    closeFileManager,
    files,
    currentFolder,
    setCurrentFolder,
    loading,
    error,
    fetchFiles,
    uploadFiles,
    createFolder,
    renameFolder,
    deleteFolder,
    deleteFile,
    onSelectCallback,
    acceptedTypes,
  };

  return (
    <FileManagerContext.Provider value={value}>
      {children}
    </FileManagerContext.Provider>
  );
};
