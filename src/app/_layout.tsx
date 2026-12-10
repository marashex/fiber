import { Overpass_400Regular } from '@expo-google-fonts/overpass/400Regular';
import { Overpass_600SemiBold } from '@expo-google-fonts/overpass/600SemiBold';
import { Overpass_700Bold } from '@expo-google-fonts/overpass/700Bold';
import { Overpass_800ExtraBold } from '@expo-google-fonts/overpass/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';

import AppTabs from '@/components/app-tabs';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const lightNavigation = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Colors.light.paper, text: Colors.light.ink },
};
const darkNavigation = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: Colors.dark.paper, text: Colors.dark.ink },
};

export default function RootLayout() {
  const scheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    Overpass_400Regular,
    Overpass_600SemiBold,
    Overpass_700Bold,
    Overpass_800ExtraBold,
  });
  // If the fonts fail, carry on with the system font instead of a blank page.
  if (!fontsLoaded && fontError == null) return null;

  return (
    <ThemeProvider value={scheme === 'dark' ? darkNavigation : lightNavigation}>
      <AppTabs />
    </ThemeProvider>
  );
}
