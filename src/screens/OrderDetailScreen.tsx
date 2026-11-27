import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Linking,
  Switch,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { WooOrder, WooOrderNote } from '../types';
import {
  formatPrice,
  toPersianDigits,
  getOrderStatusTitle,
  formatPersianDate,
  formatWhatsAppUrl,
  generateInvoiceHtml,
  generateShippingLabelHtml,
} from '../utils/helpers';
import {
  Phone,
  MapPin,
  Send,
  FileText,
  Tag,
  Copy,
  MessageCircle,
  StickyNote,
} from 'lucide-react-native';

const STATUS_LIST = [
  { id: 'processing', title: 'در حال انجام' },
  { id: 'completed', title: 'تکمیل شده' },
  { id: 'on-hold', title: 'در انتظار بررسی' },
  { id: 'cancelled', title: 'لغو شده' },
  { id: 'refunded', title: 'مسترد شده' },
];

export const OrderDetailScreen = ({ route }: any) => {
  const { orderId } = route.params;
  const { activeStore, api } = useStore();
  const { colors, isDark } = useTheme();
  const [order, setOrder] = useState<WooOrder | null>(null);
  const [notes, setNotes] = useState<WooOrderNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [isCustomerNote, setIsCustomerNote] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    if (!api) return;
    try {
      setIsLoading(true);
      const [orderData, notesData] = await Promise.all([
        api.getOrder(orderId),
        api.getOrderNotes(orderId).catch(() => []),
      ]);
      setOrder(orderData);
      setNotes(notesData);
    } catch (e) {
      console.error('Error fetching order detail:', e);
      Alert.alert('خطا', 'عدم دریافت اطلاعات سفارش.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangeStatus = async (newStatus: string) => {
    if (!api || !order) return;
    try {
      setIsUpdating(true);
      const updated = await api.updateOrderStatus(order.id, newStatus);
      setOrder(updated);
      Alert.alert('موفقیت', 'وضعیت سفارش بروزرسانی شد.');
    } catch (e) {
      Alert.alert('خطا', 'امکان تغییر وضعیت سفارش وجود ندارد.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddNote = async () => {
    if (!api || !order || !noteText.trim()) return;
    try {
      setIsAddingNote(true);
      const newNote = await api.addOrderNote(order.id, noteText.trim(), isCustomerNote);
      setNotes((prev) => [newNote, ...prev]);
      setNoteText('');
      Alert.alert('موفقیت', isCustomerNote ? 'یادداشت برای مشتری ارسال شد.' : 'یادداشت داخلی ثبت شد.');
    } catch (e) {
      Alert.alert('خطا', 'ثبت یادداشت با خطا مواجه شد.');
    } finally {
      setIsAddingNote(false);
    }
  };

  const handlePrintPdf = async (type: 'invoice' | 'label') => {
    if (!order || !activeStore) return;
    try {
      setIsPrinting(true);
      const html =
        type === 'invoice'
          ? generateInvoiceHtml(order, activeStore.name, activeStore.currencySymbol)
          : generateShippingLabelHtml(order, activeStore.name, activeStore.url);

      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: type === 'invoice' ? 'اشتراک‌گذاری فاکتور رسمی' : 'چاپ برچسب پستی',
          UTI: 'com.adobe.pdf',
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch (e) {
      console.error('PDF Error:', e);
      Alert.alert('خطا', 'امکان تولید یا اشتراک‌گذاری فایل PDF وجود ندارد.');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('کپی شد', `${label} در حافظه گوشی کپی شد.`);
  };

  const handleWhatsApp = () => {
    if (!order?.billing?.phone) return;
    const customerName = `${order.billing.first_name || ''} ${order.billing.last_name || ''}`.trim() || 'مشتری گرامی';
    const statusTitle = getOrderStatusTitle(order.status, false).title;
    const msg = `سلام ${customerName} عزیز،\nسفارش شماره #${toPersianDigits(order.number || order.id)} شما از فروشگاه ${activeStore?.name || ''} هم‌اکنون در وضعیت «${statusTitle}» قرار دارد.`;
    const url = formatWhatsAppUrl(order.billing.phone, msg);
    if (url) {
      Linking.openURL(url).catch(() => Alert.alert('خطا', 'اپلیکیشن واتساپ یافت نشد.'));
    }
  };

  if (isLoading || !order) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>در حال دریافت جزئیات سفارش...</Text>
      </View>
    );
  }

  const statusInfo = getOrderStatusTitle(order.status, isDark);
  const fullAddress = [
    order.shipping?.state || order.billing?.state,
    order.shipping?.city || order.billing?.city,
    order.shipping?.address_1 || order.billing?.address_1,
  ]
    .filter(Boolean)
    .join('، ');
  const postcode = order.shipping?.postcode || order.billing?.postcode;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Info */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusBadgeText, { color: statusInfo.color }]}>{statusInfo.title}</Text>
          </View>
          <Text style={[styles.orderNumber, { color: colors.text }]}>
            سفارش #{toPersianDigits(order.number || order.id)}
          </Text>
        </View>
        <Text style={[styles.dateText, { color: colors.textMuted }]}>{formatPersianDate(order.date_created)}</Text>
        <Text style={[styles.paymentMethod, { color: colors.textSecondary }]}>
          روش پرداخت: {order.payment_method_title || 'پرداخت آنلاین'}
        </Text>

        {/* PDF & Print Actions */}
        <View style={styles.pdfActionsRow}>
          <TouchableOpacity
            style={[styles.pdfBtn, { backgroundColor: colors.primarySoft }]}
            onPress={() => handlePrintPdf('invoice')}
            disabled={isPrinting}
          >
            <FileText size={16} color={colors.primary} />
            <Text style={[styles.pdfBtnText, { color: colors.primaryText }]}>فاکتور رسمی PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pdfBtn, { backgroundColor: colors.purpleSoft }]}
            onPress={() => handlePrintPdf('label')}
            disabled={isPrinting}
          >
            <Tag size={16} color={colors.purple} />
            <Text style={[styles.pdfBtnText, { color: colors.purple }]}>برچسب پستی</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Change Status Action */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>تغییر سریع وضعیت سفارش</Text>
        <View style={styles.statusButtonsContainer}>
          {STATUS_LIST.map((s) => {
            const isCurrent = order.status.toLowerCase() === s.id;
            return (
              <TouchableOpacity
                key={s.id}
                style={[
                  styles.statusBtn,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                  isCurrent && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => handleChangeStatus(s.id)}
                disabled={isUpdating || isCurrent}
              >
                <Text style={[styles.statusBtnText, { color: isCurrent ? '#FFFFFF' : colors.textSecondary }]}>
                  {s.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Items List */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          اقلام سفارش ({toPersianDigits(order.line_items?.length || 0)} مورد)
        </Text>
        {order.line_items?.map((item) => (
          <View key={item.id} style={[styles.itemRow, { borderBottomColor: colors.divider }]}>
            <Text style={[styles.itemTotal, { color: colors.text }]}>
              {formatPrice(item.total, activeStore?.currencySymbol)}
            </Text>
            <View style={styles.itemInfo}>
              <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={[styles.itemQuantity, { color: colors.textMuted }]}>
                {toPersianDigits(item.quantity)} عدد × {formatPrice(item.price, activeStore?.currencySymbol)}
              </Text>
            </View>
          </View>
        ))}

        <View style={[styles.divider, { backgroundColor: colors.divider }]} />

        <View style={styles.summaryRow}>
          <Text style={[styles.summaryValue, { color: colors.textSecondary }]}>
            {formatPrice(order.shipping_total, activeStore?.currencySymbol)}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>هزینه ارسال:</Text>
        </View>
        {Number(order.discount_total || 0) > 0 && (
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryValue, { color: colors.danger }]}>
              {formatPrice(order.discount_total, activeStore?.currencySymbol)}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>تخفیف اعمال‌شده:</Text>
          </View>
        )}
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryValue, { color: colors.textSecondary }]}>
            {formatPrice(order.total_tax, activeStore?.currencySymbol)}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>مالیات:</Text>
        </View>
        <View style={[styles.summaryRow, { marginTop: 8 }]}>
          <Text style={[styles.totalValue, { color: colors.success }]}>
            {formatPrice(order.total, activeStore?.currencySymbol)}
          </Text>
          <Text style={[styles.totalLabel, { color: colors.text }]}>مبلغ نهایی کل:</Text>
        </View>
      </View>

      {/* Customer / Shipping Info */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>مشخصات گیرنده و ارسال</Text>
        <Text style={[styles.customerName, { color: colors.text }]}>
          {order.billing?.first_name} {order.billing?.last_name}
        </Text>

        {order.billing?.phone ? (
          <View style={styles.contactButtonsRow}>
            <TouchableOpacity
              style={[styles.contactActionBtn, { backgroundColor: colors.primarySoft }]}
              onPress={() => Linking.openURL('tel:' + order.billing.phone)}
            >
              <Phone size={15} color={colors.primary} />
              <Text style={[styles.contactActionText, { color: colors.primaryText }]}>تماس</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.contactActionBtn, { backgroundColor: colors.successSoft }]}
              onPress={handleWhatsApp}
            >
              <MessageCircle size={15} color={colors.success} />
              <Text style={[styles.contactActionText, { color: colors.success }]}>واتساپ</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.contactActionBtn, { backgroundColor: colors.surfaceAlt }]}
              onPress={() => handleCopy(order.billing.phone, 'شماره تماس')}
            >
              <Copy size={15} color={colors.textSecondary} />
              <Text style={[styles.contactActionText, { color: colors.textSecondary }]}>کپی شماره</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.addressContainer, { backgroundColor: colors.surfaceAlt }]}
          onPress={() => handleCopy(`${fullAddress}${postcode ? '\nکد پستی: ' + postcode : ''}`, 'نشانی کامل')}
          activeOpacity={0.75}
        >
          <Copy size={14} color={colors.textMuted} style={{ marginTop: 3, marginRight: 6 }} />
          <Text style={[styles.addressText, { color: colors.textSecondary }]}>
            {fullAddress || 'آدرسی ثبت نشده است'}
            {postcode ? `\nکد پستی: ${toPersianDigits(postcode)}` : ''}
          </Text>
          <MapPin size={16} color={colors.primary} style={{ marginTop: 2, marginLeft: 8 }} />
        </TouchableOpacity>
      </View>

      {/* Add Order Note + History */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>یادداشت‌های سفارش</Text>
        <TextInput
          style={[styles.noteInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
          placeholder="متن یادداشت..."
          placeholderTextColor={colors.textMuted}
          value={noteText}
          onChangeText={setNoteText}
          multiline
          numberOfLines={3}
          textAlign="right"
        />

        <View style={styles.noteSwitchRow}>
          <Switch
            value={isCustomerNote}
            onValueChange={setIsCustomerNote}
            trackColor={{ false: colors.inputBorder, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
          <Text style={[styles.noteSwitchLabel, { color: colors.textSecondary }]}>
            ارسال ایمیل/اطلاع‌رسانی به مشتری
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.addNoteBtn, { backgroundColor: colors.primary }]}
          onPress={handleAddNote}
          disabled={isAddingNote || !noteText.trim()}
        >
          {isAddingNote ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Send size={16} color="#fff" style={{ marginLeft: 6 }} />
              <Text style={styles.addNoteBtnText}>ثبت یادداشت</Text>
            </>
          )}
        </TouchableOpacity>

        {notes.length > 0 && (
          <View style={{ marginTop: 14, gap: 8 }}>
            {notes.slice(0, 8).map((n) => (
              <View
                key={n.id}
                style={[
                  styles.noteItem,
                  {
                    backgroundColor: n.customer_note ? colors.primarySoft : colors.surfaceAlt,
                    borderColor: colors.cardBorder,
                  },
                ]}
              >
                <View style={styles.noteItemHeader}>
                  <Text style={[styles.noteDate, { color: colors.textMuted }]}>
                    {formatPersianDate(n.date_created)}
                  </Text>
                  <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4 }}>
                    <StickyNote size={12} color={n.customer_note ? colors.primary : colors.textMuted} />
                    <Text style={[styles.noteType, { color: n.customer_note ? colors.primaryText : colors.textMuted }]}>
                      {n.customer_note ? 'یادداشت برای مشتری' : 'یادداشت داخلی'}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.noteBody, { color: colors.textSecondary }]}>{n.note}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...FONTS.medium,
    marginTop: 12,
    fontSize: 13,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNumber: {
    ...FONTS.extrabold,
    fontSize: 16,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    ...FONTS.bold,
    fontSize: 11,
  },
  dateText: {
    ...FONTS.regular,
    fontSize: 12,
    textAlign: 'right',
    marginTop: 6,
  },
  paymentMethod: {
    ...FONTS.medium,
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
  },
  pdfActionsRow: {
    flexDirection: 'row-reverse',
    gap: 10,
    marginTop: 14,
  },
  pdfBtn: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  pdfBtnText: {
    ...FONTS.bold,
    fontSize: 12,
  },
  cardTitle: {
    ...FONTS.bold,
    fontSize: 14,
    textAlign: 'right',
    marginBottom: 12,
  },
  statusButtonsContainer: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusBtnText: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  itemInfo: {
    flex: 1,
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  itemName: {
    ...FONTS.semibold,
    fontSize: 13,
    textAlign: 'right',
  },
  itemQuantity: {
    ...FONTS.regular,
    fontSize: 11,
    marginTop: 2,
  },
  itemTotal: {
    ...FONTS.bold,
    fontSize: 13,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  summaryLabel: {
    ...FONTS.regular,
    fontSize: 12,
  },
  summaryValue: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  totalLabel: {
    ...FONTS.bold,
    fontSize: 14,
  },
  totalValue: {
    ...FONTS.extrabold,
    fontSize: 16,
  },
  customerName: {
    ...FONTS.bold,
    fontSize: 14,
    textAlign: 'right',
    marginBottom: 10,
  },
  contactButtonsRow: {
    flexDirection: 'row-reverse',
    gap: 8,
    marginBottom: 10,
  },
  contactActionBtn: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
  },
  contactActionText: {
    ...FONTS.bold,
    fontSize: 11,
  },
  addressContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
  },
  addressText: {
    ...FONTS.regular,
    flex: 1,
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'right',
  },
  noteInput: {
    ...FONTS.regular,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    marginBottom: 10,
    minHeight: 72,
  },
  noteSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  noteSwitchLabel: {
    ...FONTS.medium,
    fontSize: 12,
  },
  addNoteBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 12,
  },
  addNoteBtnText: {
    ...FONTS.bold,
    color: '#fff',
    fontSize: 13,
  },
  noteItem: {
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
  },
  noteItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  noteType: {
    ...FONTS.bold,
    fontSize: 10,
  },
  noteDate: {
    ...FONTS.regular,
    fontSize: 10,
  },
  noteBody: {
    ...FONTS.regular,
    fontSize: 12,
    textAlign: 'right',
    lineHeight: 19,
  },
});
