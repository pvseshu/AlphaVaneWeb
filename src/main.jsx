import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store';
import { DEMO_BASENAME, IS_DEMO } from './services/dataMode';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      {/* Under /demo every route (and every in-app link) lives below the /demo prefix. */}
      <BrowserRouter basename={IS_DEMO ? DEMO_BASENAME : undefined}>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
