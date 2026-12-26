import React, { useCallback, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource-variable/jetbrains-mono';
import './styles.css';
import App from './App.jsx';
import Auth from './Auth.jsx';

// Servis token dönmediği için oturum yalnızca bellekte tutulur; uygulama kapanınca biter.
function Root() {
  const [user, setUser] = useState(null);
  const onBalance = useCallback((balance) => setUser((u) => (u ? { ...u, balance } : u)), []);
  if (!user) return <Auth onAuth={setUser} />;
  return (
    <App
      user={user}
      onBalance={onBalance}
      onLogout={() => { window.auth.logout(); setUser(null); }}
    />
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
