import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from './api';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class LocalNotificationService {
  async requestPermission() {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Failed to get permission for notifications!');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async scheduleLocalNotification(title, body, data = {}) {
    try {
      const permissionGranted = await this.requestPermission();
      if (!permissionGranted) {
        console.log('Notification permission denied');
        return false;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: title,
          body: body,
          data: data,
        },
        trigger: null, // Show immediately
      });

      console.log('Local notification scheduled successfully');
      return true;
    } catch (error) {
      console.error('Error scheduling local notification:', error);
      return false;
    }
  }

  setupNotificationHandlers() {
    // Handle notifications received while app is running
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
      this.handleNotificationReceived(notification);
    });

    // Handle user tapping on notification
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
      this.handleNotificationPress(response);
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }

  handleNotificationReceived(notification) {
    const { title, body, data } = notification.request.content;
    console.log('Received notification:', { title, body, data });
  }

  handleNotificationPress(response) {
    const { data } = response.notification.request.content;
    
    if (data?.type === 'new_food') {
      console.log('Navigate to food:', data.food_id);
      // You can use navigation here if you have access to it
      // navigation.navigate('FoodList');
    }
  }

  async initializeLocalNotifications(userId) {
    try {
      console.log('Initializing local notifications for user:', userId);
      
      // Setup notification handlers
      this.setupNotificationHandlers();
      
      // Request permission
      const permissionGranted = await this.requestPermission();
      if (permissionGranted) {
        console.log('Local notifications initialized successfully');
      } else {
        console.log('Local notification permission denied');
      }
    } catch (error) {
      console.error('Error initializing local notifications:', error);
    }
  }

  // Simulate receiving push notification from server
  async simulatePushNotification(title, body, data = {}) {
    console.log('Simulating push notification:', { title, body, data });
    return await this.scheduleLocalNotification(title, body, data);
  }
}

export default new LocalNotificationService();

