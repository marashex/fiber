import { Platform } from 'react-native';

/**
 * The whole look is paper, ink, and one highlighter.
 * Yellow means "right now": a place that is open, a shuttle about to leave. Nothing else.
 * Do not spend it on decoration.
 */
export const Colors = {
  light: {
    paper: '#FFFFFF',
    ink: '#14181F',
    muted: '#6B7280',
    rule: '#E3E6EA',
    /** A sheet of slightly darker paper under a group of rows. */
    card: '#F4F5F7',
    highlighter: '#FFE14A',
    onHighlighter: '#14181F',
  },
  dark: {
    paper: '#14181F',
    ink: '#F4F2EA',
    muted: '#9AA1AC',
    rule: '#2B313B',
    card: '#1D232C',
    highlighter: '#FFE14A',
    onHighlighter: '#14181F',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/**
 * Overpass is drawn from US highway signage. Each weight is its own font file,
 * so pick a weight by family name and leave fontWeight alone.
 */
export const Type = {
  regular: 'Overpass_400Regular',
  semibold: 'Overpass_600SemiBold',
  bold: 'Overpass_700Bold',
  extrabold: 'Overpass_800ExtraBold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Room for the native tab bar, which floats over the content. */
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 560;

/** Corner radius for cards and the sheet. Chips are fully round. */
export const Radius = {
  card: 20,
} as const;
