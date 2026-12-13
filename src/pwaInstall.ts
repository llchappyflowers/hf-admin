export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: InstallPromptEvent | null = null;
const installPromptListeners = new Set<(event: InstallPromptEvent) => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredInstallPrompt = event as InstallPromptEvent;
    installPromptListeners.forEach(listener => listener(deferredInstallPrompt!));
  });
}

export const getInstallPrompt = () => deferredInstallPrompt;

export const subscribeToInstallPrompt = (listener: (event: InstallPromptEvent) => void) => {
  installPromptListeners.add(listener);
  return () => installPromptListeners.delete(listener);
};

export const clearInstallPrompt = () => {
  deferredInstallPrompt = null;
};
