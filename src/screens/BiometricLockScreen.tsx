import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Fingerprint, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';

interface Props {
  onUnlock: () => void;
}

export const BiometricLockScreen: React.FC<Props> = ({ onUnlock }) => {
  const { colors } = useTheme();

  const promptAuth = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        onUnlock();
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'احراز هویت برای ورود به مدیریت فروشگاه',
        cancelLabel: 'لغو',
        fallbackLabel: 'استفاده از رمز گوشی',
      });
      if (res.success) {
        onUnlock();
      }
    } catch {
      onUnlock();
    }
  };

  useEffect(() => {
    promptAuth();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={[styles.iconBox, { backgroundColor: colors.primarySoft, borderColor: colors.cardBorder }]}>
        <Fingerprint size={48} color={colors.primary} />
      </View>

      <Text style={[styles.title, { color: colors.text }]}>قفل امنیتی اپلیکیشن</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        برای دسترسی به اطلاعات فروش و مدیریت فروشگاه، هویت خود را تایید نمایید.
      </Text>

      <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={promptAuth}>
        <ShieldCheck size={18} color="#FFFFFF" />
        <Text style={styles.btnText}>احراز هویت و ورود</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  iconBox: {
    width: 96,
    height: 96,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    ...FONTS.extrabold,
    fontSize: 20,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    ...FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  btn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
  },
  btnText: {
    ...FONTS.bold,
    color: '#FFFFFF',
    fontSize: 14,
  },
});
