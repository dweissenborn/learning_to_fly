import type { ReactNode } from 'react';
import logo from './logo.webp';
import sky from './cover.webp';

export function FlightLogo() {
  return <img className="flight-logo" src={logo} alt="Learning to Fly" />;
}

export function Boarding({ children }: { children: ReactNode }) {
  return <main className="boarding">
    <div className="blue-sky" aria-hidden>
      <img src={sky} alt="" fetchPriority="high" />
      <div className="wind" />
    </div>
    <div className="check-in">
      <FlightLogo />
      <div className="air-paper stack">{children}</div>
    </div>
  </main>;
}
