import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { FileManagerProvider } from './context/FileManagerContext';
import { ThemeProvider } from './context/ThemeContext';
import { router } from './router';

export default function App() {
  return (
    <ThemeProvider>
      <FileManagerProvider>
        <AppProvider>
          <RouterProvider router={router} />
        </AppProvider>
      </FileManagerProvider>
    </ThemeProvider>
  );
}
