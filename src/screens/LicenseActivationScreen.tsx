import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import { KeyRound, ShieldCheck, Smartphone, ExternalLink } from 'lucide-react-native';
import { LicenseService, getDeviceId, LICENSE_SERVER_URL } from '../services/licenseService';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';

interface Props {
  onSuccess: () => void;
}

export const LicenseActivationScreen: React.FC<Props> = ({ onSuccess }) => {
  const { colors } = useTheme();
  const [licenseKey, setLicenseKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [deviceId, setDeviceId] = useState('');

  useEffect(() => {
    getDeviceId().then(setDeviceId);
  }, []);

  const handleActivate = async () => {
    if (!licenseKey.trim()) {
      Alert.alert('خطا', 'لطفاً کد لایسنس را وارد نمایید.');
      return;
    }

    setIsLoading(true);
    const result = await LicenseService.verifyAndActivate(licenseKey);
    setIsLoading(false);

    if (result.success) {
      Alert.alert('فعال‌سازی موفق', result.message, [
        {
          text: 'ورود به اپلیکیشن',
          onPress: onSuccess,
        },
      ]);
    } else {
      Alert.alert('خطای فعال‌سازی', result.message);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft, borderColor: colors.cardBorder }]}>
          <KeyRound size={40} color={colors.primary} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>فعال‌سازی لایسنس اپلیکیشن</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          برای استفاده از امکانات حرفه‌ای مدیریت ووکامرس، کد لایسنس دریافتی خود را وارد نمایید.
        </Text>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>کد لایسنس شما</Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text },
            ]}
            placeholder="مثلاً: WCAPP-8F3A-99B2"
            placeholderTextColor={colors.textMuted}
            value={licenseKey}
            onChangeText={setLicenseKey}
            autoCapitalize="characters"
            autoCorrect={false}
          />

          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.primary }, isLoading && styles.btnDisabled]}
            onPress={handleActivate}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.btnText}>تایید و فعال‌سازی</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.buyLinkBtn}
            onPress={() => Linking.openURL(LICENSE_SERVER_URL)}
          >
            <ExternalLink size={14} color={colors.primary} />
            <Text style={[styles.buyLinkText, { color: colors.primaryText }]}>
              خرید آنلاین لایسنس از وب‌سایت
            </Text>
          </TouchableOpacity>
        </View>

        {/* Security badge & Device Info */}
        <View style={[styles.infoCard, { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder }]}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoText, { color: colors.textMuted }]}>
              شناسه امنیتی دستگاه: {deviceId ? deviceId.slice(0, 16) + '...' : 'در حال شناسایی...'}
            </Text>
            <Smartphone size={16} color={colors.textMuted} style={{ marginLeft: 6 }} />
          </View>
          <View style={[styles.infoRow, { marginTop: 8 }]}>
            <Text style={[styles.infoText, { color: colors.textMuted }]}>
              لایسنس به سخت‌افزار این گوشی متصل خواهد شد.
            </Text>
            <ShieldCheck size={16} color={colors.success} style={{ marginLeft: 6 }} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100%',
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1,
  },
  title: {
    ...FONTS.extrabold,
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    ...FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  card: {
    width: '100%',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
  },
  label: {
    ...FONTS.bold,
    fontSize: 13,
    textAlign: 'right',
    marginBottom: 8,
  },
  input: {
    ...FONTS.bold,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 16,
  },
  btn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnText: {
    ...FONTS.bold,
    color: '#ffffff',
    fontSize: 15,
  },
  buyLinkBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 6,
  },
  buyLinkText: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  infoCard: {
    width: '100%',
    marginTop: 20,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  infoRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    ...FONTS.regular,
    fontSize: 11,
    textAlign: 'right',
  },
});
