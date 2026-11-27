import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { Store, ChevronDown, Moon, Sun } from 'lucide-react-native';

interface Props {
  onOpenStoreModal: () => void;
}

export const StoreHeader: React.FC<Props> = ({ onOpenStoreModal }) => {
  const { activeStore } = useStore();
  const { colors, isDark, toggleTheme } = useTheme();

  return (
    <View style={[styles.header, { backgroundColor: colors.headerBg, borderBottomColor: colors.divider }]}>
      <TouchableOpacity
        style={[styles.themeBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder }]}
        onPress={toggleTheme}
        activeOpacity={0.7}
      >
        {isDark ? <Sun size={18} color="#FBBF24" /> : <Moon size={18} color="#475569" />}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.storeSelector, { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder }]}
        onPress={onOpenStoreModal}
        activeOpacity={0.7}
      >
        <View style={[styles.iconContainer, { backgroundColor: colors.primarySoft }]}>
          <Store size={18} color={colors.primary} />
        </View>
        <View style={styles.storeInfo}>
          <Text style={[styles.storeLabel, { color: colors.textMuted }]}>فروشگاه فعال</Text>
          <Text style={[styles.storeName, { color: colors.text }]} numberOfLines={1}>
            {activeStore ? activeStore.name : 'فروشگاهی انتخاب نشده'}
          </Text>
        </View>
        <ChevronDown size={18} color={colors.textMuted} style={styles.chevron} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  themeBtn: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeSelector: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 13,
    borderWidth: 1,
  },
  iconContainer: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  storeInfo: {
    flex: 1,
    alignItems: 'flex-end',
  },
  storeLabel: {
    ...FONTS.regular,
    fontSize: 10,
    textAlign: 'right',
  },
  storeName: {
    ...FONTS.bold,
    fontSize: 13,
    textAlign: 'right',
  },
  chevron: {
    marginRight: 6,
  },
});
