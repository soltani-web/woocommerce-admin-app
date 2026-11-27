import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { StoreConfig } from '../types';
import { Plus, Check, Trash2, X, Globe, ShieldCheck } from 'lucide-react-native';
import { WooCommerceService } from '../services/api';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const StoreModal: React.FC<Props> = ({ visible, onClose }) => {
  const { stores, activeStore, selectStore, addStore, removeStore } = useStore();
  const { colors } = useTheme();
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [consumerKey, setConsumerKey] = useState('');
  const [consumerSecret, setConsumerSecret] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('تومان');
  const [isTesting, setIsTesting] = useState(false);

  const handleAddStore = async () => {
    if (!name.trim() || !url.trim() || !consumerKey.trim() || !consumerSecret.trim()) {
      Alert.alert('خطا', 'لطفاً تمام فیلدهای الزامی را پر کنید.');
      return;
    }

    setIsTesting(true);
    const tempStore: StoreConfig = {
      id: 'temp',
      name: name.trim(),
      url: url.trim(),
      consumerKey: consumerKey.trim(),
      consumerSecret: consumerSecret.trim(),
      currencySymbol: currencySymbol.trim() || 'تومان',
      createdAt: Date.now(),
    };

    const service = new WooCommerceService(tempStore);
    const testResult = await service.testConnection();

    setIsTesting(false);

    if (testResult.success) {
      await addStore({
        name: tempStore.name,
        url: tempStore.url,
        consumerKey: tempStore.consumerKey,
        consumerSecret: tempStore.consumerSecret,
        currencySymbol: tempStore.currencySymbol,
      });
      setName('');
      setUrl('');
      setConsumerKey('');
      setConsumerSecret('');
      setIsAdding(false);
      Alert.alert('موفقیت', 'فروشگاه جدید با موفقیت متصل و به صورت رمزنگاری‌شده ذخیره شد.');
    } else {
      Alert.alert('خطا در اتصال', testResult.message);
    }
  };

  const handleDelete = (id: string, storeName: string) => {
    Alert.alert('حذف فروشگاه', `آیا از حذف فروشگاه «${storeName}» مطمئن هستید؟`, [
      { text: 'انصراف', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: () => removeStore(id) },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { backgroundColor: colors.modalOverlay }]}
      >
        <View style={[styles.container, { backgroundColor: colors.card }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.divider }]}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.text }]}>
              {isAdding ? 'افزودن فروشگاه جدید' : 'مدیریت و انتخاب فروشگاه'}
            </Text>
          </View>

          {isAdding ? (
            <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
              <View style={[styles.securityNote, { backgroundColor: colors.successSoft }]}>
                <Text style={[styles.securityNoteText, { color: colors.success }]}>
                  کلیدهای دسترسی شما در حافظه امن رمزنگاری‌شده دستگاه ذخیره می‌شوند.
                </Text>
                <ShieldCheck size={16} color={colors.success} style={{ marginLeft: 6 }} />
              </View>

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>نام فروشگاه (دلخواه)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="مثلاً: فروشگاه دیجی‌استایل"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                textAlign="right"
              />

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>آدرس سایت (URL)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="https://myshop.com"
                placeholderTextColor={colors.textMuted}
                value={url}
                onChangeText={setUrl}
                autoCapitalize="none"
                keyboardType="url"
              />

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Consumer Key (کلید مصرف‌کننده)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="ck_xxxxxxxxxxxxxxxxxxxxxxxx"
                placeholderTextColor={colors.textMuted}
                value={consumerKey}
                onChangeText={setConsumerKey}
                autoCapitalize="none"
              />

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Consumer Secret (رمز مصرف‌کننده)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="cs_xxxxxxxxxxxxxxxxxxxxxxxx"
                placeholderTextColor={colors.textMuted}
                value={consumerSecret}
                onChangeText={setConsumerSecret}
                autoCapitalize="none"
                secureTextEntry
              />

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>واحد پول</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="تومان"
                placeholderTextColor={colors.textMuted}
                value={currencySymbol}
                onChangeText={setCurrencySymbol}
                textAlign="right"
              />

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: colors.success }]}
                  onPress={handleAddStore}
                  disabled={isTesting}
                >
                  {isTesting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.submitBtnText}>تست اتصال و ذخیره امن</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: colors.surfaceAlt }]}
                  onPress={() => setIsAdding(false)}
                >
                  <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>بازگشت به لیست</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : (
            <View style={{ flex: 1 }}>
              <FlatList
                data={stores}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ padding: 16 }}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Globe size={48} color={colors.textMuted} />
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>هیچ فروشگاهی ثبت نشده است.</Text>
                    <Text style={[styles.emptySubText, { color: colors.textMuted }]}>
                      برای شروع روی دکمه افزودن فروشگاه بزنید.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const isSelected = activeStore?.id === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.storeItem,
                        { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                        isSelected && { borderColor: colors.primary, backgroundColor: colors.primarySoft },
                      ]}
                      onPress={() => {
                        selectStore(item.id);
                        onClose();
                      }}
                    >
                      <TouchableOpacity onPress={() => handleDelete(item.id, item.name)} style={styles.deleteBtn}>
                        <Trash2 size={18} color={colors.danger} />
                      </TouchableOpacity>

                      <View style={styles.storeDetails}>
                        <View style={{ flexDirection: 'row-reverse', alignItems: 'center' }}>
                          <Text style={[styles.storeItemName, { color: colors.text }]}>{item.name}</Text>
                          {isSelected && (
                            <View style={[styles.activeBadge, { backgroundColor: colors.primary }]}>
                              <Text style={styles.activeBadgeText}>فعال</Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.storeItemUrl, { color: colors.textMuted }]} numberOfLines={1}>
                          {item.url}
                        </Text>
                      </View>

                      {isSelected && (
                        <View style={styles.checkIcon}>
                          <Check size={18} color={colors.primary} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                }}
              />

              <View style={[styles.footer, { borderTopColor: colors.divider }]}>
                <TouchableOpacity
                  style={[styles.addStoreBtn, { backgroundColor: colors.primary }]}
                  onPress={() => setIsAdding(true)}
                >
                  <Plus size={20} color="#fff" style={{ marginLeft: 8 }} />
                  <Text style={styles.addStoreBtnText}>افزودن فروشگاه جدید</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  container: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '90%',
    minHeight: '55%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderBottomWidth: 1,
  },
  title: {
    ...FONTS.bold,
    fontSize: 16,
    textAlign: 'right',
  },
  closeBtn: {
    padding: 4,
  },
  securityNote: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 12,
    marginBottom: 14,
  },
  securityNoteText: {
    ...FONTS.medium,
    fontSize: 11,
    flex: 1,
    textAlign: 'right',
  },
  storeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1.5,
  },
  storeDetails: {
    flex: 1,
    alignItems: 'flex-end',
    marginRight: 12,
  },
  storeItemName: {
    ...FONTS.bold,
    fontSize: 14,
  },
  storeItemUrl: {
    ...FONTS.regular,
    fontSize: 11,
    marginTop: 3,
  },
  activeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 8,
  },
  activeBadgeText: {
    ...FONTS.bold,
    fontSize: 10,
    color: '#ffffff',
  },
  checkIcon: {
    marginLeft: 6,
  },
  deleteBtn: {
    padding: 8,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  addStoreBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
  },
  addStoreBtnText: {
    ...FONTS.bold,
    color: '#ffffff',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    ...FONTS.bold,
    fontSize: 15,
    marginTop: 12,
  },
  emptySubText: {
    ...FONTS.regular,
    fontSize: 12,
    marginTop: 4,
  },
  formContainer: {
    padding: 20,
  },
  inputLabel: {
    ...FONTS.semibold,
    fontSize: 12,
    marginBottom: 6,
    textAlign: 'right',
  },
  input: {
    ...FONTS.regular,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    marginBottom: 14,
  },
  formActions: {
    marginTop: 6,
    marginBottom: 24,
  },
  btn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  submitBtnText: {
    ...FONTS.bold,
    color: '#fff',
    fontSize: 14,
  },
  cancelBtnText: {
    ...FONTS.semibold,
    fontSize: 13,
  },
});
