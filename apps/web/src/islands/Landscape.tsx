import home from '../flight/map.webp';
import gull from './gull.webp';
import cape from './cape.webp';
import fossil from './fossil.webp';
import reef from './reef.webp';
import star from './star.webp';
import rail from './rail.webp';
import airfield from './airfield.webp';
import australia from './australia.webp';
import milo from './milo.webp';

export const scenes: Record<string, string> = { home, gull, cape, fossil, reef, star, rail, airfield, australia };

// Glints follow the waterline, hillside lamps or sky in each painting.
const lights: Record<string, number[][]> = {
  home: [[70,280],[82,319],[910,115],[920,150],[352,473],[590,502]],
  gull: [[107,170],[68,163],[297,280],[446,286],[524,307],[142,269]],
  reef: [[265,233],[378,210],[607,219],[396,279],[545,205],[230,330]],
  cape: [[65,163],[102,200],[54,251],[208,328],[318,287],[137,312]],
  star: [[458,38],[614,85],[404,59],[814,81],[341,325],[221,277],[590,190]],
  fossil: [[43,171],[79,200],[37,215],[174,249],[201,291],[94,277]],
  australia: [[445,162],[519,172],[556,185],[447,367],[324,427],[284,451]],
  rail: [[403,150],[331,139],[349,179],[94,249],[473,189]],
  airfield: [[41,239],[105,218],[181,212],[82,253],[567,169]],
};

export function Landscape({ id }: { id: string }) {
  return <div className="weather" aria-hidden>
    {id === 'home' && <img className="milo" alt="" src={milo} />}
    <svg viewBox="0 0 1000 560" fill="#fffce8">
      {lights[id].map(([x,y], i) => <path className="glint" key={x} transform={'translate(' + x + ' ' + y + ')'}
        style={{ animationDelay: i * .31 + 's' }} d="M0-14Q1-1 16 0Q1 1 0 14Q-1 1-16 0Q-1-1 0-14" />)}
      {id === 'rail' && [0,1,2,3,4].map(i => <g key={i} className="puff" style={{ animationDelay: i * .45 + 's' }}>
        <circle cx="99" cy="231" r="10" /><circle cx="103" cy="219" r="9" /><circle cx="112" cy="228" r="10" />
      </g>)}
      {id === 'star' && <path className="shooting-star" d="M200 0L0 4a4 4 0 0 1 0-8Z" />}
      {(id === 'gull' || id === 'cape' || id === 'home') && <g className="gulls" stroke="#2e4a63" strokeWidth="1.5">
        {[0,1,2].map(i => <path key={i} style={{ animationDelay: i * 130 + 'ms' }} transform={'translate(' + 36*i + ' ' + (i===1 ? 16 : 0) + ')'}
          d="M-22-9Q-7-10 0 0Q9-10 22-9Q9-6 1 5H-1Q-9-6-22-9Z" />)}
      </g>}
      {(id === 'australia' || id === 'airfield' || id === 'fossil' || id === 'rail') &&
        [0,1,2].map(i => <g key={i} style={{ animationDelay: i * .5 + 's' }} className="tumble">
          <path fill={id === 'rail' ? '#ffe2e9' : i === 1 ? '#ef9d2b' : '#ffe06d'} stroke="#88532e" strokeWidth="1.1"
            d="M-14-5Q2-12 15 5Q-6 11-14-5Z" />
          <path d="M-18-7L6 2" fill="none" stroke="#9c6025" strokeWidth="1.4" />
        </g>)}
      {id === 'reef' && <g className="school">
        {[0,1,2].map(i => <g key={i} transform={'translate(' + 53*i + ' ' + 17*(i%2) + ')'}>
          <path d="M-24-12L-13-2Q4-21 21 0Q4 18-13 2L-24 12Z" fill="#ffb52c" stroke="#713e2d" strokeWidth="2" />
          <path d="M-3-8Q-6 0-3 7" stroke="white" strokeWidth="5" fill="none" /><circle cx="11" cy="-2" r="2" fill="#14203a" />
        </g>)}
      </g>}
    </svg>
  </div>;
}
