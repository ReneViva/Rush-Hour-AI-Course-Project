import { createRoot } from 'react-dom/client';
import '@fontsource-variable/public-sans';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import '@fontsource-variable/jetbrains-mono';
import { App } from './app/App';
import './styles/styles.css';

createRoot(document.getElementById('root')!).render(<App />);
