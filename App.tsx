import React, { useState, useEffect } from 'react';
import { I18nManager, StatusBar, View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { StoreProvider } from './src/context/StoreContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { LicenseService, LicenseData } from './src/services/licenseService';
import { FONTS } from './src/theme/theme';

// Screens
import { DashboardScreen } from './src/screens/DashboardScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { OrderDetailScreen } from './src/screens/OrderDetailScreen';
import { ProductsScreen } from './src/screens/ProductsScreen';
import { CustomersScreen } from './src/screens/CustomersScreen';
import { SettingsScreen, BIOMETRIC_STORAGE_KEY } from './src/screens/SettingsScreen';
import { CouponsScreen } from './src/screens/CouponsScreen';
import { ReviewsScreen } from './src/screens/ReviewsScreen';
import { LicenseActivationScreen } from './src/screens/LicenseActivationScreen';
import { BiometricLockScreen } from './src/screens/BiometricLockScreen';

// Keep splash visible until fonts & license load
SplashScreen.preventAutoHideAsync().catch(() => {});

// Icons
import { LayoutDashboard, ShoppingCart, Package, Users, Settings } from 'lucide-react-native';

// Force RTL layout
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();
const OrdersStack = createNativeStackNavigator();

function OrdersStackNavigator() {
  const { colors } = useTheme();
  return (
    <OrdersStack.Navigator
      screenOptions={{
        headerTitleAlign: 'center',
        headerStyle: { backgroundColor: colors.headerBg },
        headerTitleStyle: { ...FONTS.bold, fontSize: 16, color: colors.text },
        headerShadowVisible: false,
      }}
    >
      <OrdersStack.Screen
        name="OrdersList"
        component={OrdersScreen}
        options={{ title: 'مدیریت سفارش‌ها' }}
      />
    </OrdersStack.Navigator>
  );
}

function MainTabs({ onLicenseRemoved }: { onLicenseRemoved: () => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerTitleAlign: 'center',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 62 + (insets.bottom > 0 ? insets.bottom - 4 : 0),
          paddingBottom: bottomPadding,
          paddingTop: 8,
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.divider,
        },
        tabBarLabelStyle: {
          ...FONTS.semibold,
          fontSize: 11,
        },
        headerStyle: {
          backgroundColor: colors.headerBg,
        },
        headerTitleStyle: {
          ...FONTS.bold,
          fontSize: 16,
          color: colors.text,
        },
        headerShadowVisible: false,
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{
          title: 'داشبورد',
          headerTitle: 'پیشخوان فروشگاه',
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="OrdersTab"
        component={OrdersStackNavigator}
        options={{
          headerShown: false,
          title: 'سفارشات',
          tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="ProductsTab"
        component={ProductsScreen}
        options={{
          title: 'محصولات',
          headerTitle: 'مدیریت محصولات و انبار',
          tabBarIcon: ({ color, size }) => <Package color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="CustomersTab"
        component={CustomersScreen}
        options={{
          title: 'مشتریان',
          headerTitle: 'لیست مشتریان',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        options={{
          title: 'تنظیمات',
          headerTitle: 'تنظیمات و امکانات',
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />,
        }}
      >
        {(props) => <SettingsScreen {...props} onLicenseRemoved={onLicenseRemoved} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function AppContent() {
  const { colors, isDark } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    'Peyda-Regular': require('./assets/fonts/Peyda-Regular.otf'),
    'Peyda-Medium': require('./assets/fonts/Peyda-Medium.otf'),
    'Peyda-SemiBold': require('./assets/fonts/Peyda-SemiBold.otf'),
    'Peyda-Bold': require('./assets/fonts/Peyda-Bold.otf'),
    'Peyda-ExtraBold': require('./assets/fonts/Peyda-ExtraBold.otf'),
  });

  const [license, setLicense] = useState<LicenseData | null>(null);
  const [isCheckingLicense, setIsCheckingLicense] = useState(true);
  const [isLockedByBiometric, setIsLockedByBiometric] = useState(false);

  const checkStartup = async () => {
    try {
      setIsCheckingLicense(true);
      const [licResult, bioFlag] = await Promise.all([
        LicenseService.revalidateStoredLicense(),
        AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY),
      ]);

      if (licResult.isValid && licResult.data) {
        setLicense(licResult.data);
        setIsLockedByBiometric(bioFlag === 'true');
      } else {
        setLicense(null);
      }
    } catch (e) {
      console.error('Startup check error:', e);
      setLicense(null);
    } finally {
      setIsCheckingLicense(false);
    }
  };

  useEffect(() => {
    checkStartup();
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && !isCheckingLicense) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, isCheckingLicense]);

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.bg,
          card: colors.headerBg,
          text: colors.text,
          border: colors.divider,
          primary: colors.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.bg,
          card: colors.headerBg,
          text: colors.text,
          border: colors.divider,
          primary: colors.primary,
        },
      };

  if ((!fontsLoaded && !fontError) || isCheckingLicense) {
    return (
      <>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </>
    );
  }

  if (!license) {
    return (
      <>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
        <LicenseActivationScreen onSuccess={checkStartup} />
      </>
    );
  }

  if (isLockedByBiometric) {
    return (
      <>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
        <BiometricLockScreen onUnlock={() => setIsLockedByBiometric(false)} />
      </>
    );
  }

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.headerBg} />
      <StoreProvider>
        <NavigationContainer theme={navTheme}>
          <RootStack.Navigator
            screenOptions={{
              headerTitleAlign: 'center',
              headerBackTitle: 'بازگشت',
              headerStyle: { backgroundColor: colors.headerBg },
              headerTitleStyle: { ...FONTS.bold, fontSize: 16, color: colors.text },
              headerTintColor: colors.primary,
              headerShadowVisible: false,
            }}
          >
            <RootStack.Screen name="MainTabs" options={{ headerShown: false }}>
              {() => <MainTabs onLicenseRemoved={() => setLicense(null)} />}
            </RootStack.Screen>
            <RootStack.Screen
              name="OrderDetail"
              component={OrderDetailScreen}
              options={{ title: 'جزئیات و فاکتور سفارش' }}
            />
            <RootStack.Screen
              name="Coupons"
              component={CouponsScreen}
              options={{ title: 'مدیریت کدهای تخفیف' }}
            />
            <RootStack.Screen
              name="Reviews"
              component={ReviewsScreen}
              options={{ title: 'مدیریت دیدگاه‌های مشتریان' }}
            />
          </RootStack.Navigator>
        </NavigationContainer>
      </StoreProvider>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
