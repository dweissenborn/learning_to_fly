import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/700.css';
import '@fontsource/atkinson-hyperlegible-next/800.css';
import '@fontsource/lexend/400.css';
import '@fontsource/lexend/700.css';
import './styles.css';
import './flight/flight.css';
import { App, Safe } from './App';
import { GearProvider } from './gear';
import { Recovery } from './Recovery';
import { recoverArcade } from './arcade/book';
import { recoverRipple } from './flight/rippleBook';
import { recoverFlags } from './flight/flagBook';
import { recoverMoon } from './flight/moonBook';
import { recoverAnswers } from './db';

const recovering = new URLSearchParams(location.search).has('recover');
if (!recovering) {
  recoverAnswers();
  void recoverArcade();
  void recoverRipple();
  void recoverMoon();
  void recoverFlags();
}
createRoot(document.getElementById('root')!).render(<StrictMode><Safe>
  {recovering ? <Recovery /> : <GearProvider><App /></GearProvider>}
</Safe></StrictMode>);
