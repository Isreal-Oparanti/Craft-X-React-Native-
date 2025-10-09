import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AuthGuard from '../components/ProtectedLayout';
import Header from '../components/header';

export default function TabsLayout() {
  return (
    <AuthGuard>
      <Header title="Craft X" showMenu={true} />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#6A5ACD',
          tabBarInactiveTintColor: '#666',
          tabBarStyle: {
            paddingVertical: 8,
            height: 60,
          },
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="create-story"
          options={{
            title: 'Create Story',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="create" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="library"
          options={{
            title: 'Library',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="library" size={size} color={color} />
            ),
          }}
        />
      </Tabs>
    </AuthGuard>
  );
}