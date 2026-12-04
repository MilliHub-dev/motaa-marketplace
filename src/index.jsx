import React from 'react';
import ReactDOM from 'react-dom/client';
import './assets/index.css';
import App from './App.jsx';
import "animate.css/animate.compat.css";
import reportWebVitals from './reportWebVitals';
import { glassEnabled, isIOS } from './utils/platform';
import { reloadForNewVersion } from './utils/lazyPage';
import './utils/installApp'; // listens for the browser's "install this site" offer from the first moment
import { registerServiceWorker } from './utils/webPush';
import { listenForPushSounds, primeNotifySound } from './utils/notifySound';

// Vite fires this when a code-split chunk (or its CSS) fails to load — usually
// because a new version was deployed. Reload once to pick it up.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

// The service worker shows push notifications (public/sw.js). Production only: in development Vite serves the
// app differently and a worker left over from testing would just get in the way.
if (import.meta.env.PROD) window.addEventListener('load', () => { registerServiceWorker(); });

// The Motaa sound for new messages, notifications and pushes while the site is open (src/utils/notifySound.js)
primeNotifySound();
listenForPushSounds();

// Hooks for platform-specific CSS (see assets/index.css)
if (isIOS) document.documentElement.classList.add('ios');
if (glassEnabled) document.documentElement.classList.add('glass');


const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
