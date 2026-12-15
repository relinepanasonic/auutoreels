import { loadFont as loadCinzel } from '@remotion/google-fonts/Cinzel';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadJakarta } from '@remotion/google-fonts/PlusJakartaSans';

export const cinzel = loadCinzel('normal', { weights: ['700', '900'], subsets: ['latin'] });
export const oswald = loadOswald('normal', { weights: ['500', '700'], subsets: ['latin'] });
export const playfair = loadPlayfair('italic', { weights: ['400', '700'], subsets: ['latin'] });
export const jakarta = loadJakarta('normal', { weights: ['600', '700', '800'], subsets: ['latin'] });

export const COLORS = {
  bgDark: '#0E0B09',
  bgWarm: '#1B140F',
  gold: '#E8B84B',
  goldLight: '#F9E4A2',
  goldDark: '#B57D1E',
  orange: '#E85D26',
  emerald: '#1E9E7A',
  emeraldDark: '#0B3A2C',
  crimson: '#D13B2B',
  crimsonDark: '#47120D',
  yellowBanner: '#EED068',
  white: '#F7F5F0',
  muted: '#C8BFAF',
};

export const CALLOUT_STYLES: Record<
  string,
  { bg: string; border: string; text: string }
> = {
  teal: {
    bg: 'rgba(11, 58, 44, 0.9)',
    border: '#1E9E7A',
    text: '#A7F3D0',
  },
  gold: {
    bg: 'rgba(42, 30, 12, 0.9)',
    border: '#E8B84B',
    text: '#F9E4A2',
  },
  orange: {
    bg: 'rgba(58, 22, 10, 0.9)',
    border: '#E85D26',
    text: '#FFD1BD',
  },
  emerald: {
    bg: 'rgba(10, 52, 38, 0.92)',
    border: '#2DD4A3',
    text: '#D1FAE5',
  },
  red: {
    bg: 'rgba(71, 18, 13, 0.92)',
    border: '#E54838',
    text: '#FECACA',
  },
};
