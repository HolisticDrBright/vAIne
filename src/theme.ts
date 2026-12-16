import { dark } from './appearance';
export const colors = dark
  ? ({
      ink: '#101610',
      panel: '#1B251E',
      panelSoft: '#25332A',
      line: '#526758',
      gold: '#E3C28A',
      blue: '#426642',
      lilac: '#B6CCAD',
      text: '#F5F5EC',
      muted: '#BBC9BC',
      green: '#A6D9A3',
      danger: '#FDA99E',
      white: '#FFFFFF',
      cream: '#152018',
      sageWash: '#24352A',
      oliveDark: '#BCD9AD',
    } as const)
  : ({
      ink: '#F6F3EA',
      panel: '#FFFEFA',
      panelSoft: '#EFEEE6',
      line: '#D8D6C9',
      gold: '#70613B',
      blue: '#496140',
      lilac: '#879878',
      text: '#293624',
      muted: '#687067',
      green: '#48613C',
      danger: '#B55F55',
      white: '#FFFFFF',
      cream: '#FBF9F3',
      sageWash: '#EEF1E7',
      oliveDark: '#536649',
    } as const);

export const radius = {
  small: 12,
  medium: 16,
  large: 22,
  pill: 999,
} as const;

export const fonts = {
  display: 'Georgia',
  body: 'System',
} as const;

export const shadows = {
  card: {
    shadowColor: '#4F5747',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 3,
  },
} as const;
