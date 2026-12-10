import { Platform } from 'react-native';

/**
 * The whole look is blue paper, navy ink, white cards, and one highlighter.
 * Yellow means "right now": a place that is open, a shuttle about to leave. Nothing else.
 * Do not spend it on decoration. Blue is the ground, never a signal.
 */
export const Colors = {
  light: {
    paper: '#E6EEF8',
    ink: '#11284A',
    muted: '#5D7290',
    rule: '#CBD8E8',
    /** The sheet a group of rows sits on, floating over the paper. */
    card: '#FFFFFF',
    /** The soft shadow under a card. Tinted navy, never gray. */
    shadow: 'rgba(17, 40, 74, 0.08)',
    highlighter: '#FFE14A',
    onHighlighter: '#11284A',
  },
  dark: {
    paper: '#0C1A2D',
    ink: '#EAF0F8',
    muted: '#93A5BD',
    rule: '#22354E',
    card: '#15263D',
    shadow: 'rgba(0, 0, 0, 0.25)',
    highlighter: '#FFE14A',
    onHighlighter: '#11284A',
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
  card: 24,
} as const;
