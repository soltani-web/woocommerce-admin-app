import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { WooReview } from '../types';
import { formatPersianDate, stripHtml, toPersianDigits } from '../utils/helpers';
import { MessageSquareText, Star, Check, Clock, Trash2 } from 'lucide-react-native';

const REVIEW_FILTERS = [
  { id: 'all', title: 'همه دیدگاه‌ها' },
  { id: 'hold', title: 'در انتظار تایید' },
  { id: 'approved', title: 'تایید شده' },
];

export const ReviewsScreen = () => {
  const { activeStore, api } = useStore();
  const { colors } = useTheme();
  const [reviews, setReviews] = useState<WooReview[]>([]);
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReviews = useCallback(async () => {
    if (!api) {
      setIsLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setIsLoading(true);
      const data = await api.getReviews({ status: filter, per_page: 30 });
      setReviews(data);
    } catch (e) {
      console.error('Reviews load error:', e);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [api, filter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews, activeStore]);

  const handleUpdateStatus = async (id: number, status: 'approved' | 'hold') => {
    if (!api) return;
    try {
      await api.updateReviewStatus(id, status);
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      Alert.alert('موفقیت', status === 'approved' ? 'دیدگاه تایید و منتشر شد.' : 'دیدگاه در انتظار بررسی قرار گرفت.');
    } catch {
      Alert.alert('خطا', 'بروزرسانی وضعیت دیدگاه با خطا مواجه شد.');
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('حذف دیدگاه', 'آیا از حذف کامل این دیدگاه مطمئن هستید؟', [
      { text: 'انصراف', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: async () => {
          if (!api) return;
          try {
            await api.deleteReview(id);
            setReviews((prev) => prev.filter((r) => r.id !== id));
          } catch {
            Alert.alert('خطا', 'حذف دیدگاه با خطا مواجه شد.');
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={[styles.filterBar, { borderBottomColor: colors.divider }]}>
        {REVIEW_FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              style={[
                styles.filterChip,
                { backgroundColor: colors.card, borderColor: colors.cardBorder },
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setFilter(f.id)}
            >
              <Text style={[styles.filterText, { color: active ? '#FFFFFF' : colors.textMuted }]}>
                {f.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadReviews();
              }}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <MessageSquareText size={46} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>دیدگاهی یافت نشد</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isApproved = item.status === 'approved';
            return (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <View style={styles.headerRow}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: isApproved ? colors.successSoft : colors.warningSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: isApproved ? colors.success : colors.warning },
                      ]}
                    >
                      {isApproved ? 'تایید شده' : 'در انتظار تایید'}
                    </Text>
                  </View>

                  <View style={styles.reviewerBox}>
                    <Text style={[styles.reviewerName, { color: colors.text }]}>{item.reviewer}</Text>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={12}
                          color={s <= item.rating ? '#F59E0B' : colors.divider}
                          fill={s <= item.rating ? '#F59E0B' : 'transparent'}
                        />
                      ))}
                    </View>
                  </View>
                </View>

                {item.product_name ? (
                  <Text style={[styles.productName, { color: colors.primaryText }]} numberOfLines={1}>
                    محصول: {item.product_name}
                  </Text>
                ) : (
                  <Text style={[styles.productName, { color: colors.textMuted }]}>
                    کد محصول #{toPersianDigits(item.product_id)}
                  </Text>
                )}

                <Text style={[styles.reviewBody, { color: colors.textSecondary }]}>
                  {stripHtml(item.review)}
                </Text>

                <Text style={[styles.dateText, { color: colors.textMuted }]}>
                  {formatPersianDate(item.date_created)}
                </Text>

                <View style={[styles.actionsRow, { borderTopColor: colors.divider }]}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}
                    onPress={() => handleDelete(item.id)}
                  >
                    <Trash2 size={14} color={colors.danger} />
                    <Text style={[styles.actionText, { color: colors.danger }]}>حذف</Text>
                  </TouchableOpacity>

                  {isApproved ? (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: colors.warningSoft }]}
                      onPress={() => handleUpdateStatus(item.id, 'hold')}
                    >
                      <Clock size={14} color={colors.warning} />
                      <Text style={[styles.actionText, { color: colors.warning }]}>عدم نمایش</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: colors.successSoft }]}
                      onPress={() => handleUpdateStatus(item.id, 'approved')}
                    >
                      <Check size={14} color={colors.success} />
                      <Text style={[styles.actionText, { color: colors.success }]}>تایید و انتشار</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterBar: {
    flexDirection: 'row-reverse',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { ...FONTS.semibold, fontSize: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16 },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { ...FONTS.bold, fontSize: 15, marginTop: 12 },
  card: {
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { ...FONTS.bold, fontSize: 11 },
  reviewerBox: { alignItems: 'flex-end' },
  reviewerName: { ...FONTS.bold, fontSize: 14 },
  starsRow: { flexDirection: 'row-reverse', gap: 2, marginTop: 3 },
  productName: { ...FONTS.semibold, fontSize: 12, textAlign: 'right', marginBottom: 6 },
  reviewBody: { ...FONTS.regular, fontSize: 13, textAlign: 'right', lineHeight: 20, marginBottom: 8 },
  dateText: { ...FONTS.regular, fontSize: 10, textAlign: 'right', marginBottom: 10 },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
  },
  actionText: { ...FONTS.bold, fontSize: 12 },
});
