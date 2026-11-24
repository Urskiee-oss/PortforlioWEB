import React from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/global.css';
import { AdminApp } from './AdminApp';

const container = document.getElementById('admin-root');
if (container) {
  createRoot(container).render(
    <React.StrictMode>
      <AdminApp />
    </React.StrictMode>,
  );
}
