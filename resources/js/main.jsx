import './bootstrap';
import '../css/app.css';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { registerServiceWorker } from './lib/registerSw';

createRoot(document.getElementById('root')).render(<App />);
registerServiceWorker();
