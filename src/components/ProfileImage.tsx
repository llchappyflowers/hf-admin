import React from 'react';
import { Camera, FolderOpen } from 'lucide-react';
import { useFileManager } from '../context/FileManagerContext';
import { getFileUrl } from '../api';

export const ProfileImage = ({
  url,
  name,
  size = "md",
  onUpload,
  editable = false
}: {
  url?: string,
  name: string,
  size?: "sm" | "md" | "lg" | "xl",
  onUpload?: (base64: string) => void,
  editable?: boolean
}) => {
  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-12 h-12 text-sm",
    lg: "w-16 h-16 text-xl",
    xl: "w-24 h-24 text-3xl"
  };
  const { openFileManager } = useFileManager();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUpload) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 200;
          const MAX_HEIGHT = 200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          onUpload(dataUrl);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className={`relative group ${sizeClasses[size]}`}>
      <div className={`w-full h-full rounded-2xl overflow-hidden bg-zinc-100 flex items-center justify-center text-zinc-400 font-black border border-zinc-200/50 shadow-sm`}>
        {url ? (
          <img 
            src={getFileUrl(url)} 
            alt={name} 
            className="w-full h-full object-cover" 
            referrerPolicy="no-referrer" 
          />
        ) : (
          <span>{name[0]}</span>
        )}
      </div>
      {editable && (
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 rounded-2xl bg-black/60 backdrop-blur-sm gap-2">
          <label className="flex items-center gap-2 text-white bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors w-full justify-center">
            <Camera size={14} />
            {(size === "lg" || size === "xl") && "Зураг"}
            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
          </label>
          <button
            type="button"
            onClick={() => openFileManager({ acceptedTypes: 'image', onSelect: (url) => onUpload?.(url) })}
            className="flex items-center gap-2 text-white bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors w-full justify-center"
          >
            <FolderOpen size={14} />
            {(size === "lg" || size === "xl") && "Менежер"}
          </button>
        </div>
      )}
    </div>
  );
};
