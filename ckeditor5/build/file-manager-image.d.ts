import { Plugin } from '@ckeditor/ckeditor5-core';
declare module '@ckeditor/ckeditor5-core' {
    interface EditorConfig {
        fileManagerOpen?: (options: {
            acceptedTypes: 'image';
            onSelect: (url: string) => void;
        }) => void;
    }
}
export declare class FileManagerImage extends Plugin {
    init(): void;
}
