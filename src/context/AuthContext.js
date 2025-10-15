import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authAPI } from '../services/api';
import FCMService from '../services/fcmService';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      console.log('AuthContext: Starting to load stored auth...');
      
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('SecureStore timeout')), 5000)
      );
      
      const loadPromise = Promise.all([
        SecureStore.getItemAsync('authToken'),
        SecureStore.getItemAsync('userData')
      ]);
      
      const [storedToken, storedUser] = await Promise.race([
        loadPromise,
        timeoutPromise
      ]);
      
      console.log('AuthContext: Loaded stored auth', { hasToken: !!storedToken, hasUser: !!storedUser });
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        console.log('AuthContext: User restored from storage');
      } else {
        console.log('AuthContext: No stored auth found');
      }
    } catch (error) {
      console.error('Error loading stored auth:', error);
      console.log('AuthContext: Continuing without stored auth');
      // Don't crash, just continue without auth
    } finally {
      console.log('AuthContext: Loading complete, setting isLoading to false');
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setIsLoading(true);
      const response = await authAPI.register(userData);
      console.log('Registration response:', response);
      
      if (response.tokens && response.tokens.access) {
        // Store token securely
        await SecureStore.setItemAsync('authToken', response.tokens.access);
        setToken(response.tokens.access);
        
        // Store user data
        await SecureStore.setItemAsync('userData', JSON.stringify(response.user));
        setUser(response.user);
        
        // Initialize FCM immediately after registration
        try {
          await FCMService.initializeFCM(response.user.id);
          console.log('✅ FCM initialized after registration');
        } catch (e) {
          console.error('❌ Failed to initialize FCM after registration:', e);
        }
        
        return { success: true, user: response.user };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Registration failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      setIsLoading(true);
      const response = await authAPI.login(username, password);
      console.log('Login response:', response);
      
      if (response.tokens && response.tokens.access) {
        // Store token securely
        await SecureStore.setItemAsync('authToken', response.tokens.access);
        setToken(response.tokens.access);
        
        // Store user data
        await SecureStore.setItemAsync('userData', JSON.stringify(response.user));
        setUser(response.user);
        
        // Initialize FCM immediately after login
        try {
          await FCMService.initializeFCM(response.user.id);
          console.log('✅ FCM initialized after login');
        } catch (e) {
          console.error('❌ Failed to initialize FCM after login:', e);
        }
        
        return { success: true, user: response.user };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const loginDelivery = async (username, password) => {
    try {
      setIsLoading(true);
      const response = await authAPI.login(username, password);
      console.log('Delivery login response:', response);
      
      if (response.tokens && response.tokens.access) {
        // Store token securely
        await SecureStore.setItemAsync('authToken', response.tokens.access);
        setToken(response.tokens.access);
        
        // Store user data
        await SecureStore.setItemAsync('userData', JSON.stringify(response.user));
        setUser(response.user);
        
        // Initialize FCM immediately after delivery login
        try {
          await FCMService.initializeFCM(response.user.id);
          console.log('✅ FCM initialized after delivery login');
        } catch (e) {
          console.error('❌ Failed to initialize FCM after delivery login:', e);
        }
        
        return { success: true, user: response.user };
      }
    } catch (error) {
      console.error('Delivery login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };


  const logout = async () => {
    try {
      // Unregister FCM before logout
      try {
        await FCMService.unregisterFCM();
        console.log('✅ FCM unregistered on logout');
      } catch (e) {
        console.error('❌ Failed to unregister FCM on logout:', e);
      }
      
      await SecureStore.deleteItemAsync('authToken');
      await SecureStore.deleteItemAsync('userData');
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const value = {
    user,
    token,
    isLoading,
    register,
    login,
    loginDelivery,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
