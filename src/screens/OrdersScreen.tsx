import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
} from 'react-native';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { WooOrder } from '../types';
import { formatPrice, toPersianDigits, getOrderStatusTitle, formatPersianDate } from '../utils/helpers';
import { Search, ShoppingCart, CheckSquare, Square, X, Layers } from 'lucide-react-native';

const STATUS_FILTERS = [
  { id: 'all', title: 'همه' },
  { id: 'processing', title: 'در حال انجام' },
  { id: 'pending', title: 'در انتظار پرداخت' },
  { id: 'on-hold', title: 'در انتظار بررسی' },
  { id: 'completed', title: 'تکمیل شده' },
  { id: 'cancelled', title: 'لغو شده' },
];

const BULK_STATUS_OPTIONS = [
  { id: 'processing', title: 'در حال انجام' },
  { id: 'completed', title: 'تکمیل شده' },
  { id: 'on-hold', title: 'در انتظار بررسی' },
  { id: 'cancelled', title: 'لغو شده' },
];

export const OrdersScreen = ({ navigation, route }: any) => {
  const { activeStore, api } = useStore();
  const { colors, isDark } = useTheme();
  const [orders, setOrders] = useState<WooOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // حالت انتخاب گروهی (Bulk Status Update)
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkModalVisible, setBulkModalVisible] = useState(false);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  useEffect(() => {
    const initialStatus = route?.params?.initialStatus;
    if (initialStatus) {
      setSelectedStatus(initialStatus);
    }
  }, [route?.params?.initialStatus]);

  const fetchOrders = useCallback(
    async (targetPage: number, overrideSearch?: string) => {
      if (!api) {
        setIsLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
        return;
      }

      if (targetPage === 1) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const query = overrideSearch !== undefined ? overrideSearch : searchQuery;

      try {
        const data = await api.getOrders({
          status: selectedStatus,
          search: query.trim() || undefined,
          page: targetPage,
          per_page: 15,
        });

        if (targetPage === 1) {
          setOrders(data);
        } else {
          setOrders((prev) => {
            const existingIds = new Set(prev.map((o) => o.id));
            const uniqueNew = data.filter((o) => !existingIds.has(o.id));
            return [...prev, ...uniqueNew];
          });
        }

        setPage(targetPage);
        setHasMore(data.length === 15);
      } catch (e) {
        console.error('Error loading orders:', e);
      } finally {
        setIsLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [api, selectedStatus, searchQuery]
  );

  useEffect(() => {
    fetchOrders(1);
  }, [selectedStatus, activeStore]);

  const handleSearch = () => {
    fetchOrders(1);
  };

  const clearSearch = () => {
    setSearchQuery('');
    fetchOrders(1, '');
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders(1);
  };

  const loadMore = () => {
    if (!isLoading && !isLoadingMore && hasMore) {
      fetchOrders(page + 1);
    }
  };

  const toggleSelectOrder = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (!api || selectedIds.length === 0) return;
    try {
      setIsBulkUpdating(true);
      await api.batchUpdateOrdersStatus(selectedIds, newStatus);
      setOrders((prev) =>
        prev.map((o) => (selectedIds.includes(o.id) ? { ...o, status: newStatus } : o))
      );
      setBulkModalVisible(false);
      exitSelectionMode();
      Alert.alert('موفقیت', `وضعیت ${toPersianDigits(selectedIds.length)} سفارش با موفقیت تغییر یافت.`);
    } catch (e) {
      Alert.alert('خطا', 'بروزرسانی گروهی سفارش‌ها با خطا مواجه شد.');
    } finally {
      setIsBulkUpdating(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Search & Bulk Toggle Bar */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={[
            styles.bulkToggleBtn,
            { backgroundColor: selectionMode ? colors.primary : colors.card, borderColor: selectionMode ? colors.primary : colors.cardBorder },
          ]}
          onPress={() => {
            if (selectionMode) {
              exitSelectionMode();
            } else {
              setSelectionMode(true);
            }
          }}
        >
          <Layers size={18} color={selectionMode ? '#FFFFFF' : colors.primary} />
        </TouchableOpacity>

        <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {searchQuery.length > 0 && (
            <TouchableOpacity style={styles.searchIconBtn} onPress={clearSearch}>
              <X size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="جستجو با شماره سفارش، نام یا تلفن..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            textAlign="right"
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchIconBtn} onPress={handleSearch}>
            <Search size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={[styles.filterScrollWrapper, { borderBottomColor: colors.divider }]}>
        <FlatList
          horizontal
          inverted
          showsHorizontalScrollIndicator={false}
          data={STATUS_FILTERS}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => {
            const isSelected = selectedStatus === item.id;
            return (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  { backgroundColor: colors.card, borderColor: colors.cardBorder },
                  isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => setSelectedStatus(item.id)}
              >
                <Text style={[styles.filterChipText, { color: isSelected ? '#FFFFFF' : colors.textMuted }]}>
                  {item.title}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Selection Banner */}
      {selectionMode && (
        <View style={[styles.selectionBanner, { backgroundColor: colors.primarySoft }]}>
          <TouchableOpacity onPress={exitSelectionMode}>
            <Text style={[styles.cancelSelectionText, { color: colors.danger }]}>لغو</Text>
          </TouchableOpacity>
          <Text style={[styles.selectionBannerText, { color: colors.primaryText }]}>
            {selectedIds.length > 0
              ? `${toPersianDigits(selectedIds.length)} سفارش انتخاب شده`
              : 'سفارش‌های مورد نظر را انتخاب کنید'}
          </Text>
        </View>
      )}

      {/* Orders List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>در حال دریافت لیست سفارشات...</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContainer, selectionMode && { paddingBottom: 90 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isLoadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={colors.primary} /> : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <ShoppingCart size={48} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>سفارشی یافت نشد</Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                هیچ سفارشی با این فیلتر یا عبارت جستجو ثبت نشده است.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const statusInfo = getOrderStatusTitle(item.status, isDark);
            const isChecked = selectedIds.includes(item.id);
            const customerName =
              item.billing?.first_name || item.shipping?.first_name
                ? (item.billing?.first_name || item.shipping?.first_name) +
                  ' ' +
                  (item.billing?.last_name || item.shipping?.last_name || '')
                : 'کاربر مهمان';

            return (
              <TouchableOpacity
                style={[
                  styles.orderCard,
                  { backgroundColor: colors.card, borderColor: isChecked ? colors.primary : colors.cardBorder },
                  isChecked && { borderWidth: 1.5 },
                ]}
                activeOpacity={0.75}
                onLongPress={() => {
                  if (!selectionMode) {
                    setSelectionMode(true);
                    setSelectedIds([item.id]);
                  }
                }}
                onPress={() => {
                  if (selectionMode) {
                    toggleSelectOrder(item.id);
                  } else {
                    navigation.navigate('OrderDetail', { orderId: item.id });
                  }
                }}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: statusInfo.color }]}>
                      {statusInfo.title}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>
                    {selectionMode &&
                      (isChecked ? (
                        <CheckSquare size={20} color={colors.primary} />
                      ) : (
                        <Square size={20} color={colors.textMuted} />
                      ))}
                    <Text style={[styles.orderNumber, { color: colors.text }]}>
                      #{toPersianDigits(item.number || item.id)}
                    </Text>
                  </View>
                </View>

                <View style={[styles.cardBody, { borderColor: colors.divider }]}>
                  <View style={styles.detailRow}>
                    <Text style={[styles.customerText, { color: colors.textSecondary }]}>{customerName}</Text>
                    <Text style={[styles.label, { color: colors.textMuted }]}>مشتری:</Text>
                  </View>
                  {item.billing?.phone ? (
                    <View style={styles.detailRow}>
                      <Text style={[styles.phoneText, { color: colors.textSecondary }]}>
                        {toPersianDigits(item.billing.phone)}
                      </Text>
                      <Text style={[styles.label, { color: colors.textMuted }]}>شماره تماس:</Text>
                    </View>
                  ) : null}
                  <View style={styles.detailRow}>
                    <Text style={[styles.dateText, { color: colors.textMuted }]}>
                      {formatPersianDate(item.date_created)}
                    </Text>
                    <Text style={[styles.label, { color: colors.textMuted }]}>تاریخ ثبت:</Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={[styles.priceText, { color: colors.success }]}>
                    {formatPrice(item.total, activeStore?.currencySymbol)}
                  </Text>
                  <View style={[styles.itemsBadge, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.itemsBadgeText, { color: colors.textSecondary }]}>
                      {toPersianDigits(item.line_items?.length || 0)} قلم کالا
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Floating Bulk Action Bar */}
      {selectionMode && selectedIds.length > 0 && (
        <View style={[styles.floatingBar, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <TouchableOpacity
            style={[styles.floatingActionBtn, { backgroundColor: colors.primary }]}
            onPress={() => setBulkModalVisible(true)}
          >
            <Text style={styles.floatingActionText}>
              تغییر وضعیت گروهی ({toPersianDigits(selectedIds.length)} سفارش)
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bulk Status Modal */}
      <Modal
        visible={bulkModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBulkModalVisible(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setBulkModalVisible(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>انتخاب وضعیت جدید برای سفارش‌ها</Text>
            </View>

            {isBulkUpdating ? (
              <View style={{ padding: 24, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textMuted }]}>در حال بروزرسانی گروهی...</Text>
              </View>
            ) : (
              <View style={{ gap: 10, marginTop: 8 }}>
                {BULK_STATUS_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.bulkStatusOption, { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder }]}
                    onPress={() => handleBulkStatusUpdate(opt.id)}
                  >
                    <Text style={[styles.bulkStatusText, { color: colors.text }]}>{opt.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
  },
  bulkToggleBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    height: 44,
  },
  searchIconBtn: {
    padding: 5,
  },
  searchInput: {
    ...FONTS.regular,
    flex: 1,
    fontSize: 13,
    paddingHorizontal: 6,
  },
  filterScrollWrapper: {
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  filterList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  selectionBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  selectionBannerText: {
    ...FONTS.bold,
    fontSize: 12,
  },
  cancelSelectionText: {
    ...FONTS.bold,
    fontSize: 12,
  },
  listContainer: {
    padding: 16,
    paddingTop: 10,
  },
  orderCard: {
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
  orderNumber: {
    ...FONTS.extrabold,
    fontSize: 15,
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
  cardBody: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 8,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginVertical: 3,
  },
  label: {
    ...FONTS.regular,
    fontSize: 11,
    marginLeft: 6,
  },
  customerText: {
    ...FONTS.semibold,
    fontSize: 13,
  },
  phoneText: {
    ...FONTS.medium,
    fontSize: 12,
  },
  dateText: {
    ...FONTS.regular,
    fontSize: 11,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceText: {
    ...FONTS.extrabold,
    fontSize: 15,
  },
  itemsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  itemsBadgeText: {
    ...FONTS.semibold,
    fontSize: 11,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    ...FONTS.medium,
    marginTop: 12,
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    ...FONTS.bold,
    fontSize: 16,
    marginTop: 12,
  },
  emptySub: {
    ...FONTS.regular,
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
  },
  floatingBar: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  floatingActionBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  floatingActionText: {
    ...FONTS.bold,
    color: '#FFFFFF',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    ...FONTS.bold,
    fontSize: 15,
  },
  bulkStatusOption: {
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  bulkStatusText: {
    ...FONTS.bold,
    fontSize: 13,
  },
});
