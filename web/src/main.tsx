import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
if ('serviceWorker' in navigator && location.port !== '5181') navigator.serviceWorker.register('/sw.js').catch(() => {});
