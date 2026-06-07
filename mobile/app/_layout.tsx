import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PlayfairDisplay_400Regular, PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_700Bold,
  });

  const [isReady, setIsReady] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (fontsLoaded || fontError) {
      setIsReady(true);
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    async function verifyAuth() {
      if (!isReady) return;

      SplashScreen.hideAsync();

      const token = await AsyncStorage.getItem('userToken');

      if (!token) {
        router.replace('/(auth)/login');
      } else {
        const inAuthGroup = segments[0] === '(auth)';
        if (inAuthGroup) {
          router.replace('/(tabs)');
        }
      }

      setAuthChecked(true);
    }

    if (!authChecked) {
      verifyAuth();
    }
  }, [isReady]);

  if (!isReady || (!fontsLoaded && !fontError)) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />
    </Stack>
  );
}