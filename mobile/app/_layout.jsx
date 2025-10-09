import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { useAuth, AuthProvider } from './context/AuthContext';
import { ActivityIndicator, View } from 'react-native';


function AuthCheck({ children }) {
  const { user, loading } = useAuth();
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    if (!loading) {
      if (user) {
        setInitialRoute('(tabs)'); 
      } else {
        setInitialRoute('index');
      }
    }
  }, [user, loading]);

  if (loading || initialRoute === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }} initialRouteName={initialRoute}>
      {/* Public routes */}
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />

      {/* Protected routes */}
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="create-story" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AuthCheck />
      </AuthProvider>
    </SafeAreaProvider>
  );
}




