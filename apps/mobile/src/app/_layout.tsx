import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { PaperProvider } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { useAuth } from '@/lib/auth-store';
import { darkTheme, lightTheme } from '@/theme';
import { ThemeModeProvider, useThemeMode } from '@/theme/theme-mode';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeModeProvider>
      <ThemedApp />
    </ThemeModeProvider>
  );
}

function ThemedApp() {
  const { scheme } = useThemeMode();
  const { loggedIn } = useAuth();
  const paperTheme = scheme === 'dark' ? darkTheme : lightTheme;
  const navBase = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <PaperProvider
      theme={paperTheme}
      settings={{ icon: (props) => <Icon {...props} name={props.name as never} /> }}>
      <ThemeProvider
        value={{
          ...navBase,
          colors: {
            ...navBase.colors,
            primary: paperTheme.colors.primary,
            background: paperTheme.colors.background,
            card: paperTheme.colors.surface,
            text: paperTheme.colors.onSurface,
            border: paperTheme.colors.outlineVariant,
          },
        }}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false }}>
          {/* logged out: only the auth screens exist; logged in: only the app */}
          <Stack.Protected guard={!loggedIn}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={loggedIn}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="account" />
            <Stack.Screen name="doctor" />
            <Stack.Screen name="appointment" />
            <Stack.Screen name="care" />
            <Stack.Screen name="health" />
            <Stack.Screen name="notifications" />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
    </PaperProvider>
  );
}
