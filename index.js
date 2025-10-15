import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';
import { getApp } from '@react-native-firebase/app';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

import App from './App';

console.log('index.js: Loading app entry point');

// Background handler for FCM
// This must be done outside of the application lifecycle
try {
  const messaging = getMessaging(getApp());
  setBackgroundMessageHandler(messaging, async remoteMessage => {
    console.log('FCM background message:', remoteMessage?.messageId || remoteMessage);
  });
} catch (error) {
  console.log('Failed to register background message handler:', error);
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

console.log('index.js: App registered');
