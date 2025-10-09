import { createContext, useContext, useState, useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../../config';

const AuthContext = createContext();

// Helper functions with fallback
const getItemAsync = async (key) => {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (e) {
    console.warn('SecureStore failed, falling back to AsyncStorage');
    return await AsyncStorage.getItem(key);
  }
};

const setItemAsync = async (key, value) => {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (e) {
    console.warn('SecureStore failed, falling back to AsyncStorage');
    await AsyncStorage.setItem(key, value);
  }
};

const deleteItemAsync = async (key) => {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (e) {
    console.warn('SecureStore failed, falling back to AsyncStorage');
    await AsyncStorage.removeItem(key);
  }
};

const AuthProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [session, setSession] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedToken = await getItemAsync('token');
        const storedUser = await getItemAsync('user');
        
        if (storedToken && storedUser) {
          const userData = JSON.parse(storedUser);
          // Ensure we have all user properties with defaults
          const fullUser = {
            id: userData.id,
            email: userData.email,
            name: userData.name || userData.email?.split('@')[0] || 'User',
            avatar: userData.avatar || null,
            isVerified: userData.isVerified || false,
            authProvider: userData.authProvider || 'email',
            subscription: userData.subscription || { plan: 'free', status: 'active' },
            preferences: userData.preferences || {
              theme: 'light',
              notifications: true,
              autoSave: true
            },
            createdAt: userData.createdAt || new Date().toISOString(),
            stats: userData.stats || {
              storiesCreated: 0,
              totalWords: 0,
              favoriteGenre: 'Adventure'
            }
          };
          setToken(storedToken);
          setUser(fullUser);
          setSession({ user: fullUser, token: storedToken });
        }
      } catch (error) {
        console.log('Error checking auth:', error);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const sendOTP = async (email) => {
    setLoading(true);
    try {
      console.log('Sending OTP to:', email);
      console.log('API URL:', `${API_BASE_URL}/api/auth/send-verification`);
      
      const response = await fetch(`${API_BASE_URL}/api/auth/send-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });
      
      console.log('Response status:', response.status);
      
      const data = await response.json();
      console.log('Response data:', data);
      
      if (response.ok) {
        // Store email temporarily for verification
        await setItemAsync('pendingEmail', email);
        return { success: true, userId: email };
      } else {
        return { success: false, error: data.error || 'Failed to send verification code' };
      }
    } catch (error) {
      console.error('Error sending OTP:', error);
      return { success: false, error: 'Network error. Please check your connection.' };
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (email, otp) => {
    setLoading(true);
    try {
      console.log('Verifying OTP for:', email, 'with code:', otp);
      
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: email,
          code: otp 
        }),
      });
      
      const data = await response.json();
      console.log('Verification response:', data);
      
      if (response.ok) {
        // Store authentication data
        await setItemAsync('token', data.token);
        
        // Create full user object with defaults
        const fullUser = {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name || data.user.email?.split('@')[0] || 'User',
          avatar: data.user.avatar || null,
          isVerified: data.user.isVerified,
          authProvider: data.user.authProvider || 'email',
          subscription: data.user.subscription || { plan: 'free', status: 'active' },
          preferences: data.user.preferences || {
            theme: 'light',
            notifications: true,
            autoSave: true
          },
          createdAt: data.user.createdAt || new Date().toISOString(),
          stats: data.user.stats || {
            storiesCreated: 0,
            totalWords: 0,
            favoriteGenre: 'Adventure'
          }
        };
        
        await setItemAsync('user', JSON.stringify(fullUser));
        
        // Clear pending email
        await deleteItemAsync('pendingEmail');
        
        // Update state
        setToken(data.token);
        setUser(fullUser);
        setSession({ user: fullUser, token: data.token });
        
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Invalid verification code' };
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return { success: false, error: 'Network error. Please check your connection.' };
    } finally {
      setLoading(false);
    }
  };

  const updateUser = async (updates) => {
    try {
      const updatedUser = { ...user, ...updates };
      await setItemAsync('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setSession({ user: updatedUser, token });
      return { success: true };
    } catch (error) {
      console.error('Error updating user:', error);
      return { success: false, error: 'Failed to update user' };
    }
  };

  const signout = async () => {
    setLoading(true);
    try {
      await deleteItemAsync('token');
      await deleteItemAsync('user');
      await deleteItemAsync('pendingEmail');
      setToken(null);
      setUser(null);
      setSession(null);
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      setLoading(false);
    }
  };

  const contextData = { 
    user, 
    token,
    session,
    sendOTP, 
    verifyOTP, 
    updateUser,
    signout,
    loading 
  };

  return (
    <AuthContext.Provider value={contextData}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export { useAuth, AuthContext, AuthProvider };