import type { Encounter } from './encounter';
import { home } from './home';
import { gull } from './gull';
import { cape } from './cape';
import { fossil } from './fossil';
import { reef } from './reef';
import { star } from './star';
import { rail } from './rail';
import { airfield } from './airfield';
import { australia } from './australia';

export const encounters: Record<string, Encounter> = { home, gull, cape, fossil, reef, star, rail, airfield, australia };
