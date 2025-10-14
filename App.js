import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import BootScreen from './src/components/BootScreen';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { Provider as PaperProvider } from 'react-native-paper';
import Toast from 'react-native-toast-message';

// Import screens
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import CustomerTabs from './src/navigation/CustomerTabs';
import DeliveryTabs from './src/navigation/DeliveryTabs';

// Import context
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';

// Import components
import ErrorBoundary from './src/components/ErrorBoundary';
import LoadingScreen from './src/components/LoadingScreen';

// Import theme
import { theme } from './src/styles/theme';
import FCMService from './src/services/fcmService';

// Notification services temporarily disabled
// import ExpoPushService from './src/services/expoPushService';
// import FCMService from './src/services/fcmService';


const Stack = createStackNavigator();

function AppNavigator() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    console.log('AppNavigator: isLoading =', isLoading, ', user =', user?.id);
    if (user) {
      // Initialize direct FCM for authenticated users
      try {
        FCMService.initializeFCM(user.id);
      } catch (e) {
        console.log('Failed to initialize FCMService:', e);
      }
      console.log('User logged in:', user.id);
    }
  }, [user, isLoading]);

  useEffect(() => {
    // Hide native splash when loading completes
    if (!isLoading) {
      (async () => {
        try {
          await SplashScreen.hideAsync();
          console.log('SplashScreen: hidden (app ready)');
        } catch (e) {
          console.log('SplashScreen hide error:', e);
        }
      })();
    }
  }, [isLoading]);

  if (isLoading) {
    console.log('AppNavigator: Showing boot screen');
    return <BootScreen message="Initializing..." />;
  }

  console.log('AppNavigator: Rendering navigation');
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          user.user_type === 'customer' ? (
            <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
          ) : (
            <Stack.Screen name="DeliveryTabs" component={DeliveryTabs} />
          )
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {

  useEffect(() => {
    console.log('App: Component mounted');
    // Keep native splash visible until the app is ready
    (async () => {
      try {
        await SplashScreen.preventAutoHideAsync();
        console.log('SplashScreen: preventAutoHide set');
      } catch (e) {
        console.log('SplashScreen prevent error:', e);
      }
    })();
    
    // Log unhandled rejections on web only
    const handleRejection = (event) => {
      console.error('Unhandled promise rejection:', event?.reason);
    };
    
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('unhandledrejection', handleRejection);
    }
    
    return () => {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('unhandledrejection', handleRejection);
      }
    };
  }, []);

  console.log('App: Rendering');

  return (
    <ErrorBoundary>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <CartProvider>
            <AppNavigator />
            <Toast />
            <StatusBar style="auto" />
          </CartProvider>
        </AuthProvider>
      </PaperProvider>
    </ErrorBoundary>
  );
}
