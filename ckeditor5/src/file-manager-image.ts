import { Plugin, icons } from '@ckeditor/ckeditor5-core';
import { ButtonView } from '@ckeditor/ckeditor5-ui';

declare module '@ckeditor/ckeditor5-core' {
	interface EditorConfig {
		fileManagerOpen?: (options: { acceptedTypes: 'image'; onSelect: (url: string) => void }) => void;
	}
}

export class FileManagerImage extends Plugin {
	init() {
		const editor = this.editor;
		const openPicker = editor.config.get('fileManagerOpen');
		editor.ui.componentFactory.add('imageFromFileManager', locale => {
			const button = new ButtonView(locale);
			button.set({ label: 'Файл менежерээс зураг сонгох', icon: icons.image, tooltip: true });
			const command = editor.commands.get('insertImage');
			if (command && openPicker) {
				button.bind('isEnabled').to(command, 'isEnabled');
				button.on('execute', () => openPicker({
					acceptedTypes: 'image',
					onSelect: url => {
						if (editor.state !== 'ready' || !/^(?:https?:\/\/|\/uploads\/)/i.test(url)) return;
						editor.execute('insertImage', { source: url });
						editor.editing.view.focus();
					}
				}));
			} else {
				button.isEnabled = false;
			}
			return button;
		});
	}
}
