import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { StoreModal } from '../components/StoreModal';
import { LicenseService, LicenseData } from '../services/licenseService';
import { toPersianDigits, formatPersianDate } from '../utils/helpers';
import {
  Store,
  ShieldCheck,
  RefreshCw,
  Smartphone,
  Moon,
  Fingerprint,
  KeyRound,
  LogOut,
  Tag,
  MessageSquareText,
} from 'lucide-react-native';

export const BIOMETRIC_STORAGE_KEY = '@woo_admin_biometric_enabled';

interface Props {
  navigation?: any;
  onLicenseRemoved?: () => void;
}

export const SettingsScreen: React.FC<Props> = ({ navigation, onLicenseRemoved }) => {
  const { stores, activeStore, api } = useStore();
  const { colors, isDark, toggleTheme } = useTheme();
  const [storeModalVisible, setStoreModalVisible] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [license, setLicense] = useState<LicenseData | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY).then((val) => {
      setBiometricEnabled(val === 'true');
    });
    LicenseService.getStoredLicense().then(setLicense);
  }, []);

  const handleTestConnection = async () => {
    if (!api) {
      Alert.alert('خطا', 'ابتدا یک فروشگاه انتخاب کنید.');
      return;
    }
    setIsTesting(true);
    const res = await api.testConnection();
    setIsTesting(false);
    if (res.success) {
      const ms = res.latencyMs ? `\nزمان پاسخ سرور: ${toPersianDigits(res.latencyMs)} میلی‌ثانیه` : '';
      Alert.alert('اتصال موفق', 'ارتباط با REST API ووکامرس پایدار و معتبر است.' + ms);
    } else {
      Alert.alert('خطا در اتصال', res.message);
    }
  };

  const handleToggleBiometric = async (nextVal: boolean) => {
    if (nextVal) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        Alert.alert('عدم پشتیبانی', 'حسگر اثر انگشت یا تشخیص چهره روی این دستگاه تنظیم نشده است.');
        return;
      }
      const auth = await LocalAuthentication.authenticateAsync({
        promptMessage: 'تایید هویت برای فعال‌سازی قفل اپلیکیشن',
        cancelLabel: 'انصراف',
      });
      if (!auth.success) return;
    }
    setBiometricEnabled(nextVal);
    await AsyncStorage.setItem(BIOMETRIC_STORAGE_KEY, nextVal ? 'true' : 'false');
  };

  const handleLogoutLicense = () => {
    Alert.alert('خروج از لایسنس', 'آیا می‌خواهید لایسنس فعلی را از این دستگاه خارج کنید؟', [
      { text: 'انصراف', style: 'cancel' },
      {
        text: 'خروج',
        style: 'destructive',
        onPress: async () => {
          await LicenseService.removeLicense();
          onLicenseRemoved?.();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <StoreModal visible={storeModalVisible} onClose={() => setStoreModalVisible(false)} />

      {/* License Status Card */}
      {license && (
        <>
          <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>وضعیت لایسنس و اشتراک</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, padding: 16 }]}>
            <View style={styles.licenseTopRow}>
              <View style={[styles.licenseBadge, { backgroundColor: colors.successSoft }]}>
                <Text style={[styles.licenseBadgeText, { color: colors.success }]}>فعال و تاییدشده</Text>
              </View>
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>
                <KeyRound size={18} color={colors.primary} />
                <Text style={[styles.menuTitle, { color: colors.text }]}>{license.buyer_name}</Text>
              </View>
            </View>

            <View style={[styles.licenseMetaBox, { backgroundColor: colors.surfaceAlt }]}>
              <Text style={[styles.licenseKeyText, { color: colors.primaryText }]}>{license.license_key}</Text>
              <Text style={[styles.licenseExpiryText, { color: colors.textMuted }]}>
                اعتبار: {license.expires_at ? formatPersianDate(license.expires_at) : 'دائمی (نامحدود)'}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.logoutLicBtn, { backgroundColor: colors.dangerSoft }]}
              onPress={handleLogoutLicense}
            >
              <LogOut size={15} color={colors.danger} />
              <Text style={[styles.logoutLicText, { color: colors.danger }]}>خروج از لایسنس فعلی</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Store Section */}
      <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>فروشگاه‌ها و ابزارها</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <TouchableOpacity style={styles.menuItem} onPress={() => setStoreModalVisible(true)}>
          <View style={styles.menuRight}>
            <View style={[styles.iconContainer, { backgroundColor: colors.primarySoft }]}>
              <Store size={20} color={colors.primary} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.menuTitle, { color: colors.text }]}>مدیریت فروشگاه‌ها</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>
                {stores.length > 0
                  ? `${toPersianDigits(stores.length)} فروشگاه ثبت شده (فعال: ${activeStore?.name || ''})`
                  : 'افزودن فروشگاه جدید'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.divider }]} />

        <TouchableOpacity style={styles.menuItem} onPress={handleTestConnection} disabled={isTesting}>
          <View style={styles.menuRight}>
            <View style={[styles.iconContainer, { backgroundColor: colors.successSoft }]}>
              <RefreshCw size={20} color={colors.success} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.menuTitle, { color: colors.text }]}>بررسی اتصال REST API</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>
                {isTesting ? 'در حال تست سرعت و اتصال...' : 'تست آنلاین بودن و تاخیر سرور فروشگاه'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {navigation && (
          <>
            <View style={[styles.divider, { backgroundColor: colors.divider }]} />
            <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Coupons')}>
              <View style={styles.menuRight}>
                <View style={[styles.iconContainer, { backgroundColor: colors.purpleSoft }]}>
                  <Tag size={20} color={colors.purple} />
                </View>
                <View style={styles.menuText}>
                  <Text style={[styles.menuTitle, { color: colors.text }]}>مدیریت کدهای تخفیف</Text>
                  <Text style={[styles.menuSub, { color: colors.textMuted }]}>ساخت و مدیریت کوپن‌های درصدی و مبلغی</Text>
                </View>
              </View>
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.divider }]} />
            <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Reviews')}>
              <View style={styles.menuRight}>
                <View style={[styles.iconContainer, { backgroundColor: colors.warningSoft }]}>
                  <MessageSquareText size={20} color={colors.warning} />
                </View>
                <View style={styles.menuText}>
                  <Text style={[styles.menuTitle, { color: colors.text }]}>مدیریت دیدگاه‌های مشتریان</Text>
                  <Text style={[styles.menuSub, { color: colors.textMuted }]}>تایید و بررسی نظرات ثبت‌شده روی محصولات</Text>
                </View>
              </View>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Appearance & Security */}
      <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>ظاهر و امنیت</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.menuItem}>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.inputBorder, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
          <View style={styles.menuRight}>
            <View style={[styles.iconContainer, { backgroundColor: colors.purpleSoft }]}>
              <Moon size={20} color={colors.purple} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.menuTitle, { color: colors.text }]}>حالت شب (Dark Mode)</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>رابط کاربری تیره لوکس و کم‌مصرف</Text>
            </View>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.divider }]} />

        <View style={styles.menuItem}>
          <Switch
            value={biometricEnabled}
            onValueChange={handleToggleBiometric}
            trackColor={{ false: colors.inputBorder, true: colors.success }}
            thumbColor="#FFFFFF"
          />
          <View style={styles.menuRight}>
            <View style={[styles.iconContainer, { backgroundColor: colors.successSoft }]}>
              <Fingerprint size={20} color={colors.success} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.menuTitle, { color: colors.text }]}>قفل بیومتریک اپلیکیشن</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>ورود با اثر انگشت یا تشخیص چهره</Text>
            </View>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.divider }]} />

        <View style={styles.menuItem}>
          <View style={styles.menuRight}>
            <View style={[styles.iconContainer, { backgroundColor: colors.warningSoft }]}>
              <ShieldCheck size={20} color={colors.warning} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.menuTitle, { color: colors.text }]}>ذخیره‌سازی سخت‌افزاری کلیدها</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>
                کلیدهای API شما در SecureStore رمزنگاری‌شده نگهداری می‌شوند.
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* About App */}
      <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>درباره اپلیکیشن</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.menuItem}>
          <View style={styles.menuRight}>
            <View style={[styles.iconContainer, { backgroundColor: colors.surfaceAlt }]}>
              <Smartphone size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.menuTitle, { color: colors.text }]}>اپلیکیشن مدیریت ووکامرس</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>
                نسخه ۲.۰.۰ لوکس (فونت پیدا + فارسی راست‌چین)
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  sectionHeader: {
    ...FONTS.bold,
    fontSize: 12,
    textAlign: 'right',
    marginBottom: 8,
    marginTop: 12,
    marginRight: 4,
  },
  card: {
    borderRadius: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  licenseTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  licenseBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  licenseBadgeText: {
    ...FONTS.bold,
    fontSize: 11,
  },
  licenseMetaBox: {
    borderRadius: 12,
    padding: 12,
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  licenseKeyText: {
    ...FONTS.bold,
    fontSize: 13,
    letterSpacing: 1,
  },
  licenseExpiryText: {
    ...FONTS.regular,
    fontSize: 11,
    marginTop: 4,
  },
  logoutLicBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  logoutLicText: {
    ...FONTS.bold,
    fontSize: 12,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  menuRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  menuText: {
    flex: 1,
    alignItems: 'flex-end',
  },
  menuTitle: {
    ...FONTS.bold,
    fontSize: 14,
    textAlign: 'right',
  },
  menuSub: {
    ...FONTS.regular,
    fontSize: 11,
    marginTop: 3,
    textAlign: 'right',
  },
  divider: { height: 1 },
});
