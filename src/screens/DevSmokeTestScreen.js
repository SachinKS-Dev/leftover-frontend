import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

const DevSmokeTestScreen = () => {
  useEffect(() => {
    (async () => {
      try {
        await SplashScreen.hideAsync();
      } catch {}
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dev Build Smoke Test</Text>
      <Text style={styles.subtitle}>Static UI rendered without APIs or navigation.</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>If you see this, dev build renders fine.</Text>
        <Text style={styles.cardBody}>Next, we can re-enable providers and navigation incrementally.</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
    color: '#2E7D32',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    padding: 16,
    backgroundColor: '#fafafa',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  cardBody: {
    fontSize: 14,
    color: '#444',
  },
});

export default DevSmokeTestScreen;


