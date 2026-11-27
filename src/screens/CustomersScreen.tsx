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
  Linking,
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { WooCustomer } from '../types';
import { formatPrice, toPersianDigits, formatWhatsAppUrl } from '../utils/helpers';
import { Search, Users, Phone, MessageCircle, Copy, X } from 'lucide-react-native';

export const CustomersScreen = () => {
  const { activeStore, api } = useStore();
  const { colors } = useTheme();
  const [customers, setCustomers] = useState<WooCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchCustomers = useCallback(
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
        const data = await api.getCustomers({
          search: query.trim() || undefined,
          page: targetPage,
          per_page: 15,
        });

        if (targetPage === 1) {
          setCustomers(data);
        } else {
          setCustomers((prev) => {
            const existingIds = new Set(prev.map((c) => c.id));
            const uniqueNew = data.filter((c) => !existingIds.has(c.id));
            return [...prev, ...uniqueNew];
          });
        }
        setPage(targetPage);
        setHasMore(data.length === 15);
      } catch (e) {
        console.error('Error loading customers:', e);
      } finally {
        setIsLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [api, searchQuery]
  );

  useEffect(() => {
    fetchCustomers(1);
  }, [activeStore]);

  const clearSearch = () => {
    setSearchQuery('');
    fetchCustomers(1, '');
  };

  const handleWhatsApp = (phone: string, name: string) => {
    const url = formatWhatsAppUrl(phone, `سلام ${name} عزیز، پیام از طرف فروشگاه ${activeStore?.name || ''}`);
    if (url) {
      Linking.openURL(url).catch(() => Alert.alert('خطا', 'اپلیکیشن واتساپ نصب نیست.'));
    }
  };

  const handleCopy = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('کپی شد', `${label} کپی شد.`);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Search Header */}
      <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        {searchQuery.length > 0 && (
          <TouchableOpacity style={styles.searchIconBtn} onPress={clearSearch}>
            <X size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="جستجوی نام یا ایمیل مشتری..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => fetchCustomers(1)}
          textAlign="right"
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.searchIconBtn} onPress={() => fetchCustomers(1)}>
          <Search size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Customer List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>در حال دریافت لیست مشتریان...</Text>
        </View>
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchCustomers(1);
              }}
              colors={[colors.primary]}
            />
          }
          onEndReached={() => {
            if (!isLoading && !isLoadingMore && hasMore) fetchCustomers(page + 1);
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isLoadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={colors.primary} /> : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Users size={48} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>مشتری‌ای یافت نشد</Text>
            </View>
          }
          renderItem={({ item }) => {
            const fullName =
              item.first_name || item.last_name
                ? ((item.first_name || '') + ' ' + (item.last_name || '')).trim()
                : item.username;
            return (
              <View style={[styles.customerCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.avatarText, { color: colors.primaryText }]}>
                      {fullName ? fullName[0] : 'ک'}
                    </Text>
                  </View>
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: colors.text }]}>{fullName}</Text>
                    <Text style={[styles.email, { color: colors.textMuted }]}>{item.email}</Text>
                  </View>
                </View>

                <View style={[styles.statsRow, { backgroundColor: colors.surfaceAlt }]}>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.success }]}>
                      {formatPrice(item.total_spent, activeStore?.currencySymbol)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textMuted }]}>مجموع خرید</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                      {toPersianDigits(item.orders_count)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textMuted }]}>تعداد سفارش</Text>
                  </View>
                </View>

                {item.billing?.phone ? (
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: colors.primarySoft }]}
                      onPress={() => Linking.openURL('tel:' + item.billing.phone)}
                    >
                      <Phone size={14} color={colors.primary} />
                      <Text style={[styles.actionBtnText, { color: colors.primaryText }]}>
                        تماس ({toPersianDigits(item.billing.phone)})
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: colors.successSoft }]}
                      onPress={() => handleWhatsApp(item.billing.phone, fullName)}
                    >
                      <MessageCircle size={15} color={colors.success} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: colors.surfaceAlt }]}
                      onPress={() => handleCopy(item.billing.phone, 'شماره موبایل')}
                    >
                      <Copy size={15} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    marginBottom: 8,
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
    paddingHorizontal: 6,
    fontSize: 13,
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
  },
  customerCard: {
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  avatarText: {
    ...FONTS.bold,
    fontSize: 17,
  },
  info: {
    flex: 1,
    alignItems: 'flex-end',
  },
  name: {
    ...FONTS.bold,
    fontSize: 14,
  },
  email: {
    ...FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderRadius: 12,
    marginVertical: 6,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    ...FONTS.extrabold,
    fontSize: 13,
  },
  statLabel: {
    ...FONTS.regular,
    fontSize: 10,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    gap: 8,
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  actionBtnText: {
    ...FONTS.bold,
    fontSize: 12,
  },
  smallBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    ...FONTS.bold,
    fontSize: 16,
    marginTop: 10,
  },
});
