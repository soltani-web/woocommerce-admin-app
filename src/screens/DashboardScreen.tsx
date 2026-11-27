import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { StoreHeader } from '../components/StoreHeader';
import { StoreModal } from '../components/StoreModal';
import { SalesChart } from '../components/SalesChart';
import { DashboardStats, WooOrder, SalesPeriod } from '../types';
import { formatPrice, toPersianDigits, getOrderStatusTitle, formatPersianDate } from '../utils/helpers';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  AlertTriangle,
  Package,
  Layers,
  ChevronLeft,
  Sparkles,
  Tag,
  MessageSquareText,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const PERIODS: { id: SalesPeriod; label: string; subtitle: string }[] = [
  { id: 'today', label: 'امروز', subtitle: 'فروش امروز' },
  { id: 'week', label: '۷ روز', subtitle: 'فروش ۷ روز اخیر' },
  { id: 'month', label: '۳۰ روز', subtitle: 'فروش ۳۰ روز اخیر' },
  { id: 'year', label: 'امسال', subtitle: 'فروش سال جاری' },
];

export const DashboardScreen = ({ navigation }: any) => {
  const { activeStore, api } = useStore();
  const { colors, isDark } = useTheme();
  const [storeModalVisible, setStoreModalVisible] = useState(false);
  const [period, setPeriod] = useState<SalesPeriod>('month');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<WooOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!api) {
      setIsLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const [statsData, ordersData] = await Promise.all([
        api.getDashboardStats(period),
        api.getOrders({ per_page: 5 }),
      ]);
      setStats(statsData);
      setRecentOrders(ordersData);
    } catch (e) {
      console.error('Error fetching dashboard:', e);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [api, period]);

  useEffect(() => {
    setIsLoading(true);
    loadData();
  }, [loadData, activeStore]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (!activeStore) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.bg }]}>
        <View style={[styles.emptyIconBox, { backgroundColor: colors.primarySoft }]}>
          <Package size={44} color={colors.primary} />
        </View>
        <Text style={[styles.noStoreTitle, { color: colors.text }]}>فروشگاهی انتخاب نشده است</Text>
        <Text style={[styles.noStoreSub, { color: colors.textMuted }]}>
          برای مشاهده آمار و مدیریت سفارشات، ابتدا یک فروشگاه ووکامرس متصل کنید.
        </Text>
        <TouchableOpacity
          style={[styles.selectStoreBtn, { backgroundColor: colors.primary }]}
          onPress={() => setStoreModalVisible(true)}
        >
          <Text style={styles.selectStoreBtnText}>انتخاب یا افزودن فروشگاه</Text>
        </TouchableOpacity>
        <StoreModal visible={storeModalVisible} onClose={() => setStoreModalVisible(false)} />
      </View>
    );
  }

  const currentPeriodInfo = PERIODS.find((p) => p.id === period) || PERIODS[2];

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <StoreHeader onOpenStoreModal={() => setStoreModalVisible(true)} />
      <StoreModal visible={storeModalVisible} onClose={() => setStoreModalVisible(false)} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Period Filter Pills */}
        <View style={[styles.periodBar, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {PERIODS.map((p) => {
            const active = period === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.periodPill, active && { backgroundColor: colors.primary }]}
                onPress={() => setPeriod(p.id)}
              >
                <Text style={[styles.periodText, { color: active ? '#FFFFFF' : colors.textMuted }]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              در حال دریافت آمار و گزارشات فروشگاه...
            </Text>
          </View>
        ) : (
          <>
            {/* Top Stat Card with Luxury Gradient */}
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mainSalesCard}
            >
              <View style={styles.salesHeader}>
                <View style={styles.salesIconBg}>
                  <TrendingUp size={20} color="#ffffff" />
                </View>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={styles.mainSalesLabel}>{currentPeriodInfo.subtitle}</Text>
                </View>
                <Sparkles size={18} color="#93c5fd" />
              </View>

              <Text style={styles.mainSalesAmount}>
                {formatPrice(stats?.totalSales, activeStore.currencySymbol)}
              </Text>

              <View style={styles.salesFooter}>
                <Text style={styles.salesFooterText}>
                  سود خالص: {formatPrice(stats?.netSales, activeStore.currencySymbol)}
                </Text>
                <Text style={styles.salesFooterText}>
                  {toPersianDigits(stats?.ordersCount || 0)} سفارش ثبت‌شده
                </Text>
              </View>
            </LinearGradient>

            {/* Quick Tools Shortcuts (Coupons & Reviews) */}
            <View style={styles.toolsRow}>
              <TouchableOpacity
                style={[styles.toolBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={() => navigation.navigate('Coupons')}
                activeOpacity={0.75}
              >
                <View style={[styles.toolIcon, { backgroundColor: colors.purpleSoft }]}>
                  <Tag size={18} color={colors.purple} />
                </View>
                <View style={styles.toolTextBox}>
                  <Text style={[styles.toolTitle, { color: colors.text }]}>کدهای تخفیف</Text>
                  <Text style={[styles.toolSub, { color: colors.textMuted }]}>ساخت و مدیریت کوپن</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.toolBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={() => navigation.navigate('Reviews')}
                activeOpacity={0.75}
              >
                <View style={[styles.toolIcon, { backgroundColor: colors.warningSoft }]}>
                  <MessageSquareText size={18} color={colors.warning} />
                </View>
                <View style={styles.toolTextBox}>
                  <Text style={[styles.toolTitle, { color: colors.text }]}>دیدگاه‌ها</Text>
                  <Text style={[styles.toolSub, { color: colors.textMuted }]}>تایید نظرات مشتریان</Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Interactive SVG Sales Chart */}
            <SalesChart points={stats?.chartPoints || []} currencySymbol={activeStore.currencySymbol} />

            {/* Quick Stats Grid */}
            <View style={styles.grid}>
              <TouchableOpacity
                style={[styles.gridCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, borderLeftColor: colors.warning }]}
                onPress={() => navigation.navigate('OrdersTab', { screen: 'OrdersList', params: { initialStatus: 'pending' } })}
                activeOpacity={0.75}
              >
                <View style={styles.gridCardHeader}>
                  <Clock size={18} color={colors.warning} />
                  <Text style={[styles.gridCardTitle, { color: colors.textMuted }]}>در انتظار پرداخت</Text>
                </View>
                <Text style={[styles.gridCardValue, { color: colors.text }]}>
                  {toPersianDigits(stats?.pendingOrdersCount || 0)}
                </Text>
                <Text style={[styles.gridCardSub, { color: colors.textMuted }]}>سفارش پرداخت‌نشده</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.gridCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, borderLeftColor: colors.success }]}
                onPress={() => navigation.navigate('OrdersTab', { screen: 'OrdersList', params: { initialStatus: 'processing' } })}
                activeOpacity={0.75}
              >
                <View style={styles.gridCardHeader}>
                  <ShoppingBag size={18} color={colors.success} />
                  <Text style={[styles.gridCardTitle, { color: colors.textMuted }]}>در حال انجام</Text>
                </View>
                <Text style={[styles.gridCardValue, { color: colors.text }]}>
                  {toPersianDigits(stats?.processingOrdersCount || 0)}
                </Text>
                <Text style={[styles.gridCardSub, { color: colors.textMuted }]}>آماده ارسال</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.gridCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, borderLeftColor: colors.danger }]}
                onPress={() => navigation.navigate('ProductsTab', { initialStock: 'outofstock' })}
                activeOpacity={0.75}
              >
                <View style={styles.gridCardHeader}>
                  <AlertTriangle size={18} color={colors.danger} />
                  <Text style={[styles.gridCardTitle, { color: colors.textMuted }]}>ناموجود در انبار</Text>
                </View>
                <Text style={[styles.gridCardValue, { color: colors.text }]}>
                  {toPersianDigits(stats?.lowStockCount || 0)}
                </Text>
                <Text style={[styles.gridCardSub, { color: colors.textMuted }]}>کالای تمام‌شده</Text>
              </TouchableOpacity>

              <View
                style={[styles.gridCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, borderLeftColor: colors.purple }]}
              >
                <View style={styles.gridCardHeader}>
                  <Layers size={18} color={colors.purple} />
                  <Text style={[styles.gridCardTitle, { color: colors.textMuted }]}>اقلام فروخته‌شده</Text>
                </View>
                <Text style={[styles.gridCardValue, { color: colors.text }]}>
                  {toPersianDigits(stats?.itemsSold || 0)}
                </Text>
                <Text style={[styles.gridCardSub, { color: colors.textMuted }]}>عدد کالا در بازه</Text>
              </View>
            </View>

            {/* Recent Orders Section */}
            <View style={styles.sectionHeader}>
              <TouchableOpacity onPress={() => navigation.navigate('OrdersTab')} style={styles.seeAllBtn}>
                <ChevronLeft size={16} color={colors.primary} />
                <Text style={[styles.seeAllText, { color: colors.primary }]}>مشاهده همه</Text>
              </TouchableOpacity>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>آخرین سفارشات</Text>
            </View>

            {recentOrders.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={[styles.emptyCardText, { color: colors.textMuted }]}>هیچ سفارشی یافت نشد.</Text>
              </View>
            ) : (
              recentOrders.map((order) => {
                const statusInfo = getOrderStatusTitle(order.status, isDark);
                return (
                  <TouchableOpacity
                    key={order.id}
                    style={[styles.orderCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                    activeOpacity={0.75}
                    onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
                  >
                    <View style={styles.orderCardTop}>
                      <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: statusInfo.color }]}>
                          {statusInfo.title}
                        </Text>
                      </View>
                      <Text style={[styles.orderNumber, { color: colors.text }]}>
                        سفارش #{toPersianDigits(order.number || order.id)}
                      </Text>
                    </View>

                    <View style={styles.orderCustomerRow}>
                      <Text style={[styles.customerName, { color: colors.textSecondary }]}>
                        {order.billing?.first_name || order.shipping?.first_name
                          ? (order.billing?.first_name || order.shipping?.first_name) +
                            ' ' +
                            (order.billing?.last_name || order.shipping?.last_name || '')
                          : 'کاربر مهمان'}
                      </Text>
                      <Text style={[styles.orderDate, { color: colors.textMuted }]}>
                        {formatPersianDate(order.date_created)}
                      </Text>
                    </View>

                    <View style={[styles.orderDivider, { backgroundColor: colors.divider }]} />

                    <View style={styles.orderCardBottom}>
                      <Text style={[styles.orderItemsCount, { color: colors.textMuted }]}>
                        {toPersianDigits(order.line_items?.length || 0)} قلم کالا
                      </Text>
                      <Text style={[styles.orderPrice, { color: colors.success }]}>
                        {formatPrice(order.total, activeStore.currencySymbol)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyIconBox: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noStoreTitle: {
    ...FONTS.bold,
    fontSize: 18,
    marginTop: 18,
    textAlign: 'center',
  },
  noStoreSub: {
    ...FONTS.regular,
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 22,
  },
  selectStoreBtn: {
    paddingVertical: 13,
    paddingHorizontal: 26,
    borderRadius: 14,
    marginTop: 22,
  },
  selectStoreBtnText: {
    ...FONTS.bold,
    color: '#fff',
    fontSize: 14,
  },
  periodBar: {
    flexDirection: 'row-reverse',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    marginBottom: 14,
  },
  periodPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  periodText: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    ...FONTS.medium,
    marginTop: 12,
    fontSize: 13,
  },
  mainSalesCard: {
    borderRadius: 22,
    padding: 20,
    marginBottom: 14,
    shadowColor: '#1d4ed8',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  salesHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 10,
  },
  salesIconBg: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 8,
    borderRadius: 12,
    marginLeft: 10,
  },
  mainSalesLabel: {
    ...FONTS.semibold,
    color: '#dbeafe',
    fontSize: 13,
    textAlign: 'right',
  },
  mainSalesAmount: {
    ...FONTS.extrabold,
    color: '#ffffff',
    fontSize: 25,
    textAlign: 'right',
    marginVertical: 4,
  },
  salesFooter: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  salesFooterText: {
    ...FONTS.medium,
    color: '#dbeafe',
    fontSize: 12,
  },
  toolsRow: {
    flexDirection: 'row-reverse',
    gap: 10,
    marginBottom: 14,
  },
  toolBtn: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  toolIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  toolTextBox: {
    flex: 1,
    alignItems: 'flex-end',
  },
  toolTitle: {
    ...FONTS.bold,
    fontSize: 13,
  },
  toolSub: {
    ...FONTS.regular,
    fontSize: 10,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  gridCard: {
    width: '48.5%',
    borderRadius: 18,
    padding: 14,
    marginBottom: 11,
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  gridCardHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  gridCardTitle: {
    ...FONTS.semibold,
    fontSize: 11,
  },
  gridCardValue: {
    ...FONTS.extrabold,
    fontSize: 21,
    textAlign: 'right',
    marginVertical: 2,
  },
  gridCardSub: {
    ...FONTS.regular,
    fontSize: 10,
    textAlign: 'right',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    ...FONTS.bold,
    fontSize: 16,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  orderCard: {
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  orderCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderNumber: {
    ...FONTS.bold,
    fontSize: 14,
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
  orderCustomerRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  customerName: {
    ...FONTS.semibold,
    fontSize: 13,
  },
  orderDate: {
    ...FONTS.regular,
    fontSize: 11,
  },
  orderDivider: {
    height: 1,
    marginBottom: 10,
  },
  orderCardBottom: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderItemsCount: {
    ...FONTS.regular,
    fontSize: 12,
  },
  orderPrice: {
    ...FONTS.extrabold,
    fontSize: 14,
  },
  emptyCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyCardText: {
    ...FONTS.regular,
    fontSize: 13,
  },
});
