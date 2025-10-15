export default {
  expo: {
    name: "LeftoverLink",
    slug: "leftoverlink",
    version: "1.0.0",
    main: "./index.js",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    plugins: [
      "expo-asset",
      "expo-font",
      "expo-secure-store",
      "expo-web-browser",
      "expo-notifications"
    ],
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.leftoverlink.app",
      infoPlist: {
        NSLocationWhenInUseUsageDescription: "This app needs access to location to calculate delivery charges based on your distance from the restaurant."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.leftoverlink.app",
      googleServicesFile: "./google-services.json",
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "POST_NOTIFICATIONS"
      ],
      config: {
        googleMaps: {
          apiKey: "" // Add if you use Google Maps
        }
      }
    },
    web: {
      favicon: "./assets/favicon.png",
      bundler: "metro"
    },
    extra: {
      eas: {
        projectId: "4c829ff9-63a9-4d15-98d1-c866570156c1"
      }
    },
    notification: {
      icon: "./assets/icon.png",
      color: "#FF6B35",
      androidMode: "default",
      androidCollapsedTitle: "New notification from LeftoverLink"
    }
  }
};

