export interface OptionTheme {
  letter: 'A' | 'B' | 'C' | 'D';
  shape: 'triangle' | 'diamond' | 'circle' | 'square';
  badgeBg: string;
  cardSurface: string;
  hoverSurface: string;
  barFill: string;
}

export const OPTION_THEMES: [OptionTheme, OptionTheme, OptionTheme, OptionTheme] = [
  {
    letter: 'A',
    shape: 'triangle',
    badgeBg: 'bg-gradient-to-br from-rose-400 to-rose-600 text-white shadow-lg shadow-rose-500/35',
    cardSurface:
      'border-rose-400/55 bg-gradient-to-br from-rose-600/30 via-rose-950/35 to-[#121A35]',
    hoverSurface: 'hover:border-rose-300 hover:from-rose-500/40',
    barFill: 'bg-gradient-to-r from-rose-400 to-pink-500',
  },
  {
    letter: 'B',
    shape: 'diamond',
    badgeBg: 'bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg shadow-cyan-500/35',
    cardSurface:
      'border-cyan-400/55 bg-gradient-to-br from-blue-600/30 via-cyan-950/30 to-[#121A35]',
    hoverSurface: 'hover:border-cyan-300 hover:from-blue-500/40',
    barFill: 'bg-gradient-to-r from-cyan-400 to-blue-500',
  },
  {
    letter: 'C',
    shape: 'circle',
    badgeBg: 'bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/35',
    cardSurface:
      'border-amber-400/55 bg-gradient-to-br from-amber-500/28 via-orange-950/30 to-[#121A35]',
    hoverSurface: 'hover:border-amber-300 hover:from-amber-500/40',
    barFill: 'bg-gradient-to-r from-amber-400 to-orange-500',
  },
  {
    letter: 'D',
    shape: 'square',
    badgeBg: 'bg-gradient-to-br from-violet-400 to-purple-600 text-white shadow-lg shadow-violet-500/35',
    cardSurface:
      'border-violet-400/55 bg-gradient-to-br from-violet-600/30 via-purple-950/35 to-[#121A35]',
    hoverSurface: 'hover:border-violet-300 hover:from-violet-500/40',
    barFill: 'bg-gradient-to-r from-violet-400 to-purple-500',
  },
];
