import {createRoot} from 'react-dom/client';
import App from './App';
import './style.css';
const node=document.getElementById('root');
if(node)createRoot(node).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(e=>console.warn('Modo sin conexión no disponible',e));
