import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { WooCoupon } from '../types';
import { formatPrice, toPersianDigits, formatPersianDate } from '../utils/helpers';
import { Tag, Plus, Copy, Trash2, X, Percent } from 'lucide-react-native';

export const CouponsScreen = () => {
  const { activeStore, api } = useStore();
  const { colors } = useTheme();
  const [coupons, setCoupons] = useState<WooCoupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [createVisible, setCreateVisible] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed_cart'>('percent');
  const [amount, setAmount] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const loadCoupons = useCallback(async () => {
    if (!api) {
      setIsLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const data = await api.getCoupons({ per_page: 40 });
      setCoupons(data);
    } catch (e) {
      console.error('Coupons error:', e);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [api]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons, activeStore]);

  const handleCopyCode = async (couponCode: string) => {
    await Clipboard.setStringAsync(couponCode);
    Alert.alert('کپی شد', `کد تخفیف «${couponCode}» کپی شد.`);
  };

  const handleDeleteCoupon = (c: WooCoupon) => {
    Alert.alert('حذف کد تخفیف', `آیا از حذف کد «${c.code}» مطمئن هستید؟`, [
      { text: 'انصراف', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: async () => {
          if (!api) return;
          try {
            await api.deleteCoupon(c.id);
            setCoupons((prev) => prev.filter((item) => item.id !== c.id));
          } catch {
            Alert.alert('خطا', 'امکان حذف کد تخفیف وجود ندارد.');
          }
        },
      },
    ]);
  };

  const handleCreateCoupon = async () => {
    if (!api || !code.trim() || !amount.trim()) {
      Alert.alert('خطا', 'کد تخفیف و مقدار تخفیف الزامی هستند.');
      return;
    }
    try {
      setIsCreating(true);
      const created = await api.createCoupon({
        code: code.trim().toLowerCase(),
        discount_type: discountType,
        amount: amount.trim(),
        minimum_amount: minAmount.trim() || undefined,
        usage_limit: usageLimit.trim() ? parseInt(usageLimit.trim(), 10) : undefined,
      });
      setCoupons((prev) => [created, ...prev]);
      setCode('');
      setAmount('');
      setMinAmount('');
      setUsageLimit('');
      setCreateVisible(false);
      Alert.alert('موفقیت', 'کد تخفیف جدید ساخته شد.');
    } catch (e) {
      Alert.alert('خطا', 'ثبت کد تخفیف با خطا مواجه شد.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setCreateVisible(true)}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>ساخت کد تخفیف جدید</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={coupons}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadCoupons();
              }}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Tag size={46} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>کد تخفیفی ثبت نشده است</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isPercent = item.discount_type === 'percent';
            return (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <View style={styles.cardHeader}>
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={[styles.iconBtn, { backgroundColor: colors.dangerSoft }]}
                      onPress={() => handleDeleteCoupon(item)}
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.iconBtn, { backgroundColor: colors.primarySoft }]}
                      onPress={() => handleCopyCode(item.code)}
                    >
                      <Copy size={15} color={colors.primary} />
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.codeBadge, { backgroundColor: colors.purpleSoft, borderColor: colors.purple }]}>
                    <Text style={[styles.codeText, { color: colors.purple }]}>{item.code.toUpperCase()}</Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>
                    مصرف‌شده: {toPersianDigits(item.usage_count)}
                    {item.usage_limit ? ` از ${toPersianDigits(item.usage_limit)}` : ' بار'}
                  </Text>
                  <Text style={[styles.amountText, { color: colors.success }]}>
                    {isPercent
                      ? `${toPersianDigits(item.amount)}٪ تخفیف`
                      : formatPrice(item.amount, activeStore?.currencySymbol)}
                  </Text>
                </View>

                {item.date_expires && (
                  <Text style={[styles.expiryText, { color: colors.textMuted }]}>
                    انقضا: {formatPersianDate(item.date_expires)}
                  </Text>
                )}
              </View>
            );
          }}
        />
      )}

      {/* Create Coupon Modal */}
      <Modal visible={createVisible} transparent animationType="fade" onRequestClose={() => setCreateVisible(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setCreateVisible(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>ایجاد کد تخفیف جدید</Text>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>کد تخفیف (انگلیسی) *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              placeholder="مثلاً: off20"
              placeholderTextColor={colors.textMuted}
              value={code}
              onChangeText={setCode}
              autoCapitalize="none"
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>نوع تخفیف</Text>
            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[
                  styles.typeChip,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                  discountType === 'fixed_cart' && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
                onPress={() => setDiscountType('fixed_cart')}
              >
                <Text style={[styles.typeText, { color: discountType === 'fixed_cart' ? colors.primaryText : colors.textSecondary }]}>
                  مبلغ ثابت ({activeStore?.currencySymbol || 'تومان'})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeChip,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                  discountType === 'percent' && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
                onPress={() => setDiscountType('percent')}
              >
                <Percent size={14} color={discountType === 'percent' ? colors.primary : colors.textMuted} />
                <Text style={[styles.typeText, { color: discountType === 'percent' ? colors.primaryText : colors.textSecondary }]}>
                  درصدی (%)
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {discountType === 'percent' ? 'درصد تخفیف *' : 'مبلغ تخفیف *'}
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              placeholder={discountType === 'percent' ? 'مثلاً: ۲۰' : 'مثلاً: ۵۰۰۰۰'}
              placeholderTextColor={colors.textMuted}
              value={amount}
              onChangeText={setAmount}
              textAlign="right"
            />

            <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>حداقل خرید</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                  keyboardType="numeric"
                  placeholder="اختیاری"
                  placeholderTextColor={colors.textMuted}
                  value={minAmount}
                  onChangeText={setMinAmount}
                  textAlign="right"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>سقف تعداد مصرف</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                  keyboardType="numeric"
                  placeholder="مثلاً: ۵۰"
                  placeholderTextColor={colors.textMuted}
                  value={usageLimit}
                  onChangeText={setUsageLimit}
                  textAlign="right"
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: colors.primary }]}
              onPress={handleCreateCoupon}
              disabled={isCreating}
            >
              {isCreating ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>ثبت و انتشار کد تخفیف</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { padding: 16, paddingBottom: 8 },
  addBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  addBtnText: { ...FONTS.bold, color: '#FFFFFF', fontSize: 13 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, paddingTop: 8 },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { ...FONTS.bold, fontSize: 15, marginTop: 12 },
  card: {
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  codeBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  codeText: { ...FONTS.extrabold, fontSize: 14, letterSpacing: 1 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountText: { ...FONTS.extrabold, fontSize: 15 },
  metaText: { ...FONTS.medium, fontSize: 12 },
  expiryText: { ...FONTS.regular, fontSize: 11, textAlign: 'right', marginTop: 6 },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 22, padding: 20 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { ...FONTS.bold, fontSize: 15 },
  label: { ...FONTS.semibold, fontSize: 12, textAlign: 'right', marginBottom: 6, marginTop: 8 },
  input: {
    ...FONTS.regular,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeChip: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  typeText: { ...FONTS.semibold, fontSize: 12 },
  submitBtn: {
    marginTop: 18,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitBtnText: { ...FONTS.bold, color: '#fff', fontSize: 13 },
});
