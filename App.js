import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { Platform, TouchableOpacity, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import BootScreen from './src/components/BootScreen';
import LogOverlay from './src/components/LogOverlay';
import { appendLog } from './src/utils/logStore';
import DevSmokeTestScreen from './src/screens/DevSmokeTestScreen';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { Provider as PaperProvider } from 'react-native-paper';
import Toast from 'react-native-toast-message';

// Toggle this to true to force static smoke test screen in dev builds
const FORCE_DEV_SMOKE = true;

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

// Notification services temporarily disabled
// import ExpoPushService from './src/services/expoPushService';
// import FCMService from './src/services/fcmService';


const Stack = createStackNavigator();

function AppNavigator() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    console.log('AppNavigator: isLoading =', isLoading, ', user =', user?.id);
    if (user) {
      // Initialize Expo Push Notifications for authenticated users (EAS build)
      // ExpoPushService.initializePushNotifications(user.id);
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
  const [showLogs, setShowLogs] = useState(true); // temporary default on during initial debug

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
    
    // Intercept console to capture logs
    const original = {
      log: console.log,
      warn: console.warn,
      error: console.error,
      info: console.info,
    };
    const make = (type) => (...args) => {
      try {
        const line = `[${type.toUpperCase()}] ${args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')}`;
        appendLog(line);
      } catch {}
      original[type](...args);
    };
    console.log = make('log');
    console.warn = make('warn');
    console.error = make('error');
    console.info = make('info');

    // Log unhandled rejections on web only
    const handleRejection = (event) => {
      console.error('Unhandled promise rejection:', event?.reason);
    };
    
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('unhandledrejection', handleRejection);
    }
    
    return () => {
      // restore consoles
      console.log = original.log;
      console.warn = original.warn;
      console.error = original.error;
      console.info = original.info;

      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('unhandledrejection', handleRejection);
      }
    };
  }, []);

  console.log('App: Rendering');

  // Force a static smoke test screen before providers/navigation to validate dev build rendering
  if (FORCE_DEV_SMOKE) {
    return (
      <>
        {showLogs && <LogOverlay visible={showLogs} onClose={() => setShowLogs(false)} />}
        {!showLogs && (
          <View style={{ position: 'absolute', bottom: 16, right: 16, zIndex: 1000 }}>
            <TouchableOpacity onPress={() => setShowLogs(true)} style={{ backgroundColor: '#2E7D32', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}>
              <Text style={{ color: '#fff' }}>Logs</Text>
            </TouchableOpacity>
          </View>
        )}
        <DevSmokeTestScreen />
      </>
    );
  }
  
  return (
    <ErrorBoundary>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <CartProvider>
            {/* Temporary toggle button to show/hide logs during bring-up */}
            {showLogs && <LogOverlay visible={showLogs} onClose={() => setShowLogs(false)} />}
            {!showLogs && (
              <View style={{ position: 'absolute', bottom: 16, right: 16, zIndex: 1000 }}>
                <TouchableOpacity onPress={() => setShowLogs(true)} style={{ backgroundColor: '#2E7D32', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}>
                  <Text style={{ color: '#fff' }}>Logs</Text>
                </TouchableOpacity>
              </View>
            )}
            <AppNavigator />
            <Toast />
            <StatusBar style="auto" />
          </CartProvider>
        </AuthProvider>
      </PaperProvider>
    </ErrorBoundary>
  );
}
