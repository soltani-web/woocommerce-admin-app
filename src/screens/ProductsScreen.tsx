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
  Image,
  Modal,
  Alert,
  ScrollView,
} from 'react-native';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { WooProduct, WooVariation } from '../types';
import { formatPrice, toPersianDigits, toEnglishDigits } from '../utils/helpers';
import {
  Search,
  Package,
  Edit3,
  X,
  Layers,
  Filter,
  Plus,
  Percent,
  CheckSquare,
  Square,
} from 'lucide-react-native';

const STOCK_FILTERS = [
  { id: 'all', title: 'همه موجودی‌ها' },
  { id: 'instock', title: 'موجود در انبار' },
  { id: 'outofstock', title: 'ناموجودها' },
  { id: 'onbackorder', title: 'پیش‌خرید' },
];

const TYPE_FILTERS = [
  { id: 'all', title: 'همه انواع' },
  { id: 'simple', title: 'ساده' },
  { id: 'variable', title: 'متغیر' },
];

const SORT_OPTIONS = [
  { id: 'date_desc', title: 'جدیدترین‌ها', orderby: 'date', order: 'desc' },
  { id: 'date_asc', title: 'قدیمی‌ترین‌ها', orderby: 'date', order: 'asc' },
  { id: 'price_desc', title: 'گران‌ترین‌ها', orderby: 'price', order: 'desc' },
  { id: 'price_asc', title: 'ارزان‌ترین‌ها', orderby: 'price', order: 'asc' },
  { id: 'title_asc', title: 'الفبایی', orderby: 'title', order: 'asc' },
];

export const ProductsScreen = ({ route }: any) => {
  const { activeStore, api } = useStore();
  const { colors, isDark } = useTheme();
  const [products, setProducts] = useState<WooProduct[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string; count: number }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Filter States
  const [selectedStock, setSelectedStock] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedSort, setSelectedSort] = useState('date_desc');
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  // Bulk Price Editor States
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [bulkPriceModalVisible, setBulkPriceModalVisible] = useState(false);
  const [bulkActionType, setBulkActionType] = useState<'increase_pct' | 'decrease_pct' | 'sale_pct' | 'increase_fixed'>('increase_pct');
  const [bulkValue, setBulkValue] = useState('');
  const [isBulkSaving, setIsBulkSaving] = useState(false);

  // Quick Edit Modal (Simple Product)
  const [editingProduct, setEditingProduct] = useState<WooProduct | null>(null);
  const [regularPrice, setRegularPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Variations Modal (Variable Product)
  const [variableProduct, setVariableProduct] = useState<WooProduct | null>(null);
  const [variations, setVariations] = useState<WooVariation[]>([]);
  const [isLoadingVariations, setIsLoadingVariations] = useState(false);
  const [editingVariation, setEditingVariation] = useState<WooVariation | null>(null);
  const [varRegularPrice, setVarRegularPrice] = useState('');
  const [varSalePrice, setVarSalePrice] = useState('');
  const [varStockQuantity, setVarStockQuantity] = useState('');
  const [isSavingVar, setIsSavingVar] = useState(false);

  // New Product Modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newRegularPrice, setNewRegularPrice] = useState('');
  const [newSalePrice, setNewSalePrice] = useState('');
  const [newStock, setNewStock] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCategory, setNewCategory] = useState<number | null>(null);
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const initialStock = route?.params?.initialStock;
    if (initialStock) {
      setSelectedStock(initialStock);
    }
  }, [route?.params?.initialStock]);

  const loadCategories = useCallback(async () => {
    if (!api) return;
    try {
      const cats = await api.getCategories();
      setCategories(cats);
    } catch (e) {
      console.log('Categories load error:', e);
    }
  }, [api]);

  const fetchProducts = useCallback(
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

      const currentSort = SORT_OPTIONS.find((s) => s.id === selectedSort) || SORT_OPTIONS[0];
      const query = overrideSearch !== undefined ? overrideSearch : searchQuery;

      try {
        const data = await api.getProducts({
          search: query.trim() || undefined,
          category: selectedCategory === 'all' ? undefined : selectedCategory,
          stock_status: selectedStock === 'all' ? undefined : selectedStock,
          type: selectedType === 'all' ? undefined : selectedType,
          orderby: currentSort.orderby,
          order: currentSort.order as any,
          page: targetPage,
          per_page: 20,
        });

        if (targetPage === 1) {
          setProducts(data);
        } else {
          setProducts((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const uniqueNew = data.filter((p) => !existingIds.has(p.id));
            return [...prev, ...uniqueNew];
          });
        }
        setPage(targetPage);
        setHasMore(data.length === 20);
      } catch (e) {
        console.error('Error fetching products:', e);
      } finally {
        setIsLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [api, searchQuery, selectedCategory, selectedStock, selectedType, selectedSort]
  );

  useEffect(() => {
    loadCategories();
  }, [loadCategories, activeStore]);

  useEffect(() => {
    fetchProducts(1);
  }, [selectedStock, selectedCategory, selectedType, selectedSort, activeStore]);

  const handleSearch = () => fetchProducts(1);

  const clearSearch = () => {
    setSearchQuery('');
    fetchProducts(1, '');
  };

  const toggleProductSelect = (id: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const exitBulkMode = () => {
    setBulkMode(false);
    setSelectedProductIds([]);
  };

  const applyBulkPriceUpdate = async () => {
    if (!api || selectedProductIds.length === 0) return;
    const numericVal = parseFloat(toEnglishDigits(bulkValue));
    if (isNaN(numericVal) || numericVal <= 0) {
      Alert.alert('خطا', 'لطفاً یک مقدار عددی معتبر وارد کنید.');
      return;
    }

    const selectedItems = products.filter((p) => selectedProductIds.includes(p.id) && p.type !== 'variable');
    if (selectedItems.length === 0) {
      Alert.alert('توجه', 'ویرایش قیمت گروهی روی محصولات ساده اعمال می‌شود.');
      return;
    }

    const updates = selectedItems.map((p) => {
      const basePrice = Number(toEnglishDigits(p.regular_price || p.price || '0')) || 0;
      if (bulkActionType === 'increase_pct') {
        const nextPrice = Math.round(basePrice * (1 + numericVal / 100));
        return { id: p.id, regular_price: String(nextPrice) };
      } else if (bulkActionType === 'decrease_pct') {
        const nextPrice = Math.max(0, Math.round(basePrice * (1 - numericVal / 100)));
        return { id: p.id, regular_price: String(nextPrice) };
      } else if (bulkActionType === 'increase_fixed') {
        const nextPrice = Math.round(basePrice + numericVal);
        return { id: p.id, regular_price: String(nextPrice) };
      } else {
        // sale_pct
        const nextSale = Math.max(0, Math.round(basePrice * (1 - numericVal / 100)));
        return { id: p.id, regular_price: String(basePrice), sale_price: String(nextSale) };
      }
    });

    try {
      setIsBulkSaving(true);
      const updatedList = await api.batchUpdateProducts(updates);
      const updatedMap = new Map(updatedList.map((u) => [u.id, u]));
      setProducts((prev) => prev.map((p) => (updatedMap.has(p.id) ? { ...p, ...updatedMap.get(p.id)! } : p)));
      setBulkPriceModalVisible(false);
      setBulkValue('');
      exitBulkMode();
      Alert.alert('موفقیت', `قیمت ${toPersianDigits(updates.length)} محصول با موفقیت بروزرسانی شد.`);
    } catch (e) {
      Alert.alert('خطا', 'بروزرسانی گروهی قیمت‌ها با خطا مواجه شد.');
    } finally {
      setIsBulkSaving(false);
    }
  };

  const handleOpenEdit = async (product: WooProduct) => {
    if (product.type === 'variable') {
      setVariableProduct(product);
      setIsLoadingVariations(true);
      try {
        if (api) {
          const vars = await api.getProductVariations(product.id);
          setVariations(vars);
        }
      } catch (e) {
        Alert.alert('خطا', 'عدم دریافت متغیرهای محصول.');
      } finally {
        setIsLoadingVariations(false);
      }
    } else {
      setEditingProduct(product);
      setRegularPrice(product.regular_price || product.price || '');
      setSalePrice(product.sale_price || '');
      setStockQuantity(product.stock_quantity !== null ? product.stock_quantity.toString() : '');
    }
  };

  const saveProductChanges = async () => {
    if (!api || !editingProduct) return;
    try {
      setIsSaving(true);
      const cleanStockStr = toEnglishDigits(stockQuantity);
      const parsedStock = cleanStockStr === '' ? null : parseInt(cleanStockStr, 10);
      const updated = await api.updateProductPriceAndStock(editingProduct.id, {
        regular_price: toEnglishDigits(regularPrice),
        sale_price: toEnglishDigits(salePrice),
        manage_stock: parsedStock !== null,
        stock_quantity: parsedStock,
        stock_status: parsedStock === 0 ? 'outofstock' : 'instock',
      });

      setProducts((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
      setEditingProduct(null);
      Alert.alert('موفقیت', 'قیمت و موجودی کالا بروزرسانی شد.');
    } catch (e) {
      Alert.alert('خطا', 'خطا در ثبت تغییرات کالا.');
    } finally {
      setIsSaving(false);
    }
  };

  const openEditSingleVariation = (v: WooVariation) => {
    setEditingVariation(v);
    setVarRegularPrice(v.regular_price || v.price || '');
    setVarSalePrice(v.sale_price || '');
    setVarStockQuantity(v.stock_quantity !== null ? v.stock_quantity.toString() : '');
  };

  const saveVariationChanges = async () => {
    if (!api || !variableProduct || !editingVariation) return;
    try {
      setIsSavingVar(true);
      const cleanStockStr = toEnglishDigits(varStockQuantity);
      const parsedStock = cleanStockStr === '' ? null : parseInt(cleanStockStr, 10);
      const updatedVar = await api.updateProductVariation(variableProduct.id, editingVariation.id, {
        regular_price: toEnglishDigits(varRegularPrice),
        sale_price: toEnglishDigits(varSalePrice),
        stock_quantity: parsedStock,
        stock_status: parsedStock === 0 ? 'outofstock' : 'instock',
      });

      setVariations((prev) => prev.map((v) => (v.id === updatedVar.id ? { ...v, ...updatedVar } : v)));
      setEditingVariation(null);
      Alert.alert('موفقیت', 'قیمت و موجودی متغیر بروزرسانی شد.');
    } catch (e) {
      Alert.alert('خطا', 'خطا در ثبت تغییرات متغیر.');
    } finally {
      setIsSavingVar(false);
    }
  };

  const handleCreateProduct = async () => {
    if (!api) return;
    const cleanPrice = toEnglishDigits(newRegularPrice);
    if (!newTitle.trim() || !cleanPrice) {
      Alert.alert('خطا', 'نام محصول و قیمت عادی الزامی هستند.');
      return;
    }

    try {
      setIsCreating(true);
      const cleanStock = toEnglishDigits(newStock);
      const payload: any = {
        name: newTitle.trim(),
        type: 'simple',
        regular_price: cleanPrice,
        sale_price: toEnglishDigits(newSalePrice) || undefined,
        sku: newSku.trim() || undefined,
        description: newDescription.trim() || undefined,
        manage_stock: !!cleanStock,
        stock_quantity: cleanStock ? parseInt(cleanStock, 10) : undefined,
        stock_status: cleanStock && parseInt(cleanStock, 10) <= 0 ? 'outofstock' : 'instock',
      };

      if (newCategory) {
        payload.categories = [{ id: newCategory }];
      }
      if (newImageUrl.trim()) {
        payload.images = [{ src: newImageUrl.trim() }];
      }

      const created = await api.createProduct(payload);
      setProducts((prev) => [created, ...prev]);

      setNewTitle('');
      setNewRegularPrice('');
      setNewSalePrice('');
      setNewStock('');
      setNewSku('');
      setNewCategory(null);
      setNewDescription('');
      setNewImageUrl('');
      setCreateModalVisible(false);

      Alert.alert('موفقیت', 'محصول جدید با موفقیت به سایت ووکامرس اضافه شد.');
    } catch (e: any) {
      console.error('Create product error:', e);
      Alert.alert('خطا', 'عدم امکان ایجاد محصول. لطفاً دسترسی‌ها و اینترنت را بررسی کنید.');
    } finally {
      setIsCreating(false);
    }
  };

  const hasActiveFilters =
    selectedStock !== 'all' || selectedCategory !== 'all' || selectedType !== 'all' || selectedSort !== 'date_desc';

  const resetAllFilters = () => {
    setSelectedStock('all');
    setSelectedCategory('all');
    setSelectedType('all');
    setSelectedSort('date_desc');
    setFilterModalVisible(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Action Row */}
      <View style={styles.topHeaderRow}>
        <TouchableOpacity
          style={[styles.iconActionBtn, { backgroundColor: colors.success }]}
          onPress={() => setCreateModalVisible(true)}
        >
          <Plus size={20} color="#ffffff" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.iconActionBtn,
            {
              backgroundColor: bulkMode ? colors.purple : colors.card,
              borderWidth: 1,
              borderColor: bulkMode ? colors.purple : colors.cardBorder,
            },
          ]}
          onPress={() => (bulkMode ? exitBulkMode() : setBulkMode(true))}
        >
          <Percent size={18} color={bulkMode ? '#ffffff' : colors.purple} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.iconActionBtn,
            {
              backgroundColor: hasActiveFilters ? colors.primary : colors.card,
              borderWidth: 1,
              borderColor: hasActiveFilters ? colors.primary : colors.cardBorder,
            },
          ]}
          onPress={() => setFilterModalVisible(true)}
        >
          <Filter size={18} color={hasActiveFilters ? '#ffffff' : colors.primary} />
        </TouchableOpacity>

        <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {searchQuery.length > 0 && (
            <TouchableOpacity style={styles.searchIconBtn} onPress={clearSearch}>
              <X size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="جستجوی کالا یا SKU..."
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

      {/* Quick Stock Filter Chips */}
      <View style={[styles.quickFilterWrapper, { borderBottomColor: colors.divider }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickFilterList}>
          {STOCK_FILTERS.map((f) => {
            const isSelected = selectedStock === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[
                  styles.quickChip,
                  { backgroundColor: colors.card, borderColor: colors.cardBorder },
                  isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => setSelectedStock(f.id)}
              >
                <Text style={[styles.quickChipText, { color: isSelected ? '#FFFFFF' : colors.textMuted }]}>
                  {f.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Bulk Price Mode Banner */}
      {bulkMode && (
        <View style={[styles.bulkBanner, { backgroundColor: colors.purpleSoft }]}>
          <TouchableOpacity onPress={exitBulkMode}>
            <Text style={[styles.bulkCancelText, { color: colors.danger }]}>لغو</Text>
          </TouchableOpacity>
          <Text style={[styles.bulkBannerText, { color: colors.purple }]}>
            {selectedProductIds.length > 0
              ? `${toPersianDigits(selectedProductIds.length)} کالا برای تغییر قیمت گروهی انتخاب شد`
              : 'محصولات ساده را برای تغییر قیمت گروهی انتخاب کنید'}
          </Text>
        </View>
      )}

      {/* Product List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>در حال فراخوانی محصولات...</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, bulkMode && { paddingBottom: 90 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchProducts(1);
              }}
              colors={[colors.primary]}
            />
          }
          onEndReached={() => {
            if (!isLoading && !isLoadingMore && hasMore) fetchProducts(page + 1);
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isLoadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={colors.primary} /> : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Package size={48} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>محصولی با این فیلترها یافت نشد</Text>
              {hasActiveFilters && (
                <TouchableOpacity style={[styles.resetBtn, { backgroundColor: colors.primary }]} onPress={resetAllFilters}>
                  <Text style={styles.resetBtnText}>حذف همه فیلترها</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => {
            const isOutOfStock =
              item.stock_status === 'outofstock' || (item.stock_quantity !== null && item.stock_quantity <= 0);
            const imageUri = item.images?.[0]?.src;
            const isVariable = item.type === 'variable';
            const categoriesText = item.categories?.map((c) => c.name).join('، ');
            const isChecked = selectedProductIds.includes(item.id);

            return (
              <TouchableOpacity
                activeOpacity={bulkMode ? 0.7 : 1}
                onPress={() => {
                  if (bulkMode && !isVariable) toggleProductSelect(item.id);
                }}
                style={[
                  styles.productCard,
                  { backgroundColor: colors.card, borderColor: isChecked ? colors.purple : colors.cardBorder },
                  isChecked && { borderWidth: 1.5 },
                ]}
              >
                <View style={styles.cardMain}>
                  <View style={styles.infoContainer}>
                    <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
                      {bulkMode &&
                        !isVariable &&
                        (isChecked ? (
                          <CheckSquare size={18} color={colors.purple} />
                        ) : (
                          <Square size={18} color={colors.textMuted} />
                        ))}
                      <Text style={[styles.productName, { color: colors.text }]} numberOfLines={2}>
                        {item.name}
                      </Text>
                      {isVariable && (
                        <View style={[styles.variableBadge, { backgroundColor: colors.purpleSoft }]}>
                          <Text style={[styles.variableBadgeText, { color: colors.purple }]}>متغیر</Text>
                        </View>
                      )}
                    </View>

                    {categoriesText ? (
                      <Text style={[styles.categoryName, { color: colors.textMuted }]} numberOfLines={1}>
                        {categoriesText}
                      </Text>
                    ) : null}

                    <View style={styles.priceRow}>
                      <Text style={[styles.priceValue, { color: colors.success }]}>
                        {formatPrice(item.price || item.regular_price, activeStore?.currencySymbol)}
                      </Text>
                      {item.sale_price ? (
                        <Text style={[styles.oldPrice, { color: colors.textMuted }]}>
                          {formatPrice(item.regular_price, activeStore?.currencySymbol)}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.stockBadgeRow}>
                      <View
                        style={[
                          styles.stockBadge,
                          { backgroundColor: isOutOfStock ? colors.dangerSoft : colors.successSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.stockBadgeText,
                            { color: isOutOfStock ? colors.danger : colors.success },
                          ]}
                        >
                          {isOutOfStock
                            ? 'ناموجود'
                            : item.stock_quantity !== null
                            ? 'موجودی: ' + toPersianDigits(item.stock_quantity) + ' عدد'
                            : 'موجود در انبار'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={[styles.productImage, { backgroundColor: colors.surfaceAlt }]} />
                  ) : (
                    <View style={[styles.noImage, { backgroundColor: colors.surfaceAlt }]}>
                      <Package size={24} color={colors.textMuted} />
                    </View>
                  )}
                </View>

                {!bulkMode && (
                  <TouchableOpacity
                    style={[styles.quickEditBtn, { backgroundColor: colors.primarySoft }]}
                    onPress={() => handleOpenEdit(item)}
                  >
                    {isVariable ? (
                      <>
                        <Layers size={15} color={colors.primary} style={{ marginLeft: 6 }} />
                        <Text style={[styles.quickEditText, { color: colors.primaryText }]}>
                          مدیریت قیمت و موجودی متغیرها
                        </Text>
                      </>
                    ) : (
                      <>
                        <Edit3 size={15} color={colors.primary} style={{ marginLeft: 6 }} />
                        <Text style={[styles.quickEditText, { color: colors.primaryText }]}>
                          ویرایش سریع قیمت و موجودی
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Floating Bulk Price Action Bar */}
      {bulkMode && selectedProductIds.length > 0 && (
        <View style={[styles.floatingBar, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <TouchableOpacity
            style={[styles.floatingActionBtn, { backgroundColor: colors.purple }]}
            onPress={() => setBulkPriceModalVisible(true)}
          >
            <Text style={styles.floatingActionText}>
              اعمال تغییر قیمت روی {toPersianDigits(selectedProductIds.length)} کالا
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bulk Price Modal */}
      <Modal
        visible={bulkPriceModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBulkPriceModalVisible(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setBulkPriceModalVisible(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>ویرایش گروهی قیمت‌ها</Text>
            </View>

            <View style={styles.filterOptionsGrid}>
              {[
                { id: 'increase_pct', title: 'افزایش درصدی (%)' },
                { id: 'decrease_pct', title: 'کاهش درصدی (%)' },
                { id: 'sale_pct', title: 'تخفیف حراج (%)' },
                { id: 'increase_fixed', title: 'افزایش مبلغ ثابت' },
              ].map((opt) => {
                const active = bulkActionType === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.filterOptionChip,
                      { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                      active && { backgroundColor: colors.purpleSoft, borderColor: colors.purple },
                    ]}
                    onPress={() => setBulkActionType(opt.id as any)}
                  >
                    <Text style={[styles.filterOptionText, { color: active ? colors.purple : colors.textSecondary }]}>
                      {opt.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
              {bulkActionType === 'increase_fixed' ? 'مبلغ افزایش (تومان)' : 'درصد تغییر (مثلاً ۱۰)'}
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              value={bulkValue}
              onChangeText={setBulkValue}
              placeholder={bulkActionType === 'increase_fixed' ? 'مثلاً ۵۰۰۰۰' : 'مثلاً ۱۵'}
              placeholderTextColor={colors.textMuted}
              textAlign="right"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.purple }]}
                onPress={applyBulkPriceUpdate}
                disabled={isBulkSaving}
              >
                {isBulkSaving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>اعمال روی کالاهای انتخابی</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setBulkPriceModalVisible(false)}
              >
                <Text style={[styles.cancelModalText, { color: colors.textSecondary }]}>انصراف</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add New Product Modal */}
      <Modal visible={createModalVisible} transparent animationType="slide" onRequestClose={() => setCreateModalVisible(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalContent, { maxHeight: '90%', backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>افزودن محصول جدید به ووکامرس</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>نام محصول *</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="مثلاً: گوشی موبایل سامسونگ S24"
                placeholderTextColor={colors.textMuted}
                value={newTitle}
                onChangeText={setNewTitle}
                textAlign="right"
              />

              <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>قیمت عادی *</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                    placeholder="مثلاً: ۲۵۰۰۰۰۰۰"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={newRegularPrice}
                    onChangeText={setNewRegularPrice}
                    textAlign="right"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>قیمت حراج</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                    placeholder="اختیاری"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={newSalePrice}
                    onChangeText={setNewSalePrice}
                    textAlign="right"
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>موجودی انبار</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                    placeholder="مثلاً: ۱۰"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={newStock}
                    onChangeText={setNewStock}
                    textAlign="right"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>کد محصول (SKU)</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                    placeholder="SAM-S24"
                    placeholderTextColor={colors.textMuted}
                    value={newSku}
                    onChangeText={setNewSku}
                    textAlign="right"
                  />
                </View>
              </View>

              <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>لینک عکس محصول (URL)</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="https://myshop.com/image.jpg"
                placeholderTextColor={colors.textMuted}
                value={newImageUrl}
                onChangeText={setNewImageUrl}
                autoCapitalize="none"
              />

              {categories.length > 0 && (
                <>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>انتخاب دسته‌بندی</Text>
                  <View style={styles.filterOptionsGrid}>
                    {categories.map((c) => {
                      const isSelected = newCategory === c.id;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          style={[
                            styles.filterOptionChip,
                            { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                            isSelected && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                          ]}
                          onPress={() => setNewCategory(isSelected ? null : c.id)}
                        >
                          <Text style={[styles.filterOptionText, { color: isSelected ? colors.primaryText : colors.textSecondary }]}>
                            {c.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>توضیحات کوتاه محصول</Text>
              <TextInput
                style={[styles.modalInput, { height: 70, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                placeholder="توضیحات معرفی محصول..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                value={newDescription}
                onChangeText={setNewDescription}
                textAlign="right"
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={handleCreateProduct}
                disabled={isCreating}
              >
                {isCreating ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>ایجاد و انتشار</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setCreateModalVisible(false)}
              >
                <Text style={[styles.cancelModalText, { color: colors.textSecondary }]}>انصراف</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Advanced Filter Modal */}
      <Modal visible={filterModalVisible} transparent animationType="slide" onRequestClose={() => setFilterModalVisible(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalContent, { maxHeight: '85%', backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>فیلترهای پیشرفته و مرتب‌سازی</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.filterSectionTitle, { color: colors.textSecondary }]}>مرتب‌سازی بر اساس</Text>
              <View style={styles.filterOptionsGrid}>
                {SORT_OPTIONS.map((s) => {
                  const isSelected = selectedSort === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[
                        styles.filterOptionChip,
                        { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                        isSelected && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                      ]}
                      onPress={() => setSelectedSort(s.id)}
                    >
                      <Text style={[styles.filterOptionText, { color: isSelected ? colors.primaryText : colors.textSecondary }]}>
                        {s.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.filterSectionTitle, { color: colors.textSecondary }]}>نوع محصول</Text>
              <View style={styles.filterOptionsGrid}>
                {TYPE_FILTERS.map((t) => {
                  const isSelected = selectedType === t.id;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.filterOptionChip,
                        { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                        isSelected && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                      ]}
                      onPress={() => setSelectedType(t.id)}
                    >
                      <Text style={[styles.filterOptionText, { color: isSelected ? colors.primaryText : colors.textSecondary }]}>
                        {t.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {categories.length > 0 && (
                <>
                  <Text style={[styles.filterSectionTitle, { color: colors.textSecondary }]}>دسته‌بندی‌های فروشگاه</Text>
                  <View style={styles.filterOptionsGrid}>
                    <TouchableOpacity
                      style={[
                        styles.filterOptionChip,
                        { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                        selectedCategory === 'all' && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                      ]}
                      onPress={() => setSelectedCategory('all')}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          { color: selectedCategory === 'all' ? colors.primaryText : colors.textSecondary },
                        ]}
                      >
                        همه دسته‌ها
                      </Text>
                    </TouchableOpacity>
                    {categories.map((c) => {
                      const isSelected = selectedCategory === c.id;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          style={[
                            styles.filterOptionChip,
                            { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder },
                            isSelected && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                          ]}
                          onPress={() => setSelectedCategory(c.id)}
                        >
                          <Text
                            style={[
                              styles.filterOptionText,
                              { color: isSelected ? colors.primaryText : colors.textSecondary },
                            ]}
                          >
                            {c.name} ({toPersianDigits(c.count)})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={() => setFilterModalVisible(false)}
              >
                <Text style={styles.saveBtnText}>اعمال فیلترها</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={resetAllFilters}
              >
                <Text style={[styles.cancelModalText, { color: colors.textSecondary }]}>پاک کردن</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Simple Product Edit Modal */}
      <Modal visible={!!editingProduct} transparent animationType="fade" onRequestClose={() => setEditingProduct(null)}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setEditingProduct(null)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>ویرایش سریع کالا</Text>
            </View>

            <Text style={[styles.modalProductName, { color: colors.textSecondary }]} numberOfLines={2}>
              {editingProduct?.name}
            </Text>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
              قیمت عادی ({activeStore?.currencySymbol || 'تومان'})
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              value={regularPrice}
              onChangeText={setRegularPrice}
              textAlign="right"
              placeholder="مثلاً ۱۰۰۰۰۰"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>قیمت فروش ویژه / حراج</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              value={salePrice}
              onChangeText={setSalePrice}
              textAlign="right"
              placeholder="اختیاری"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>تعداد موجودی در انبار</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              value={stockQuantity}
              onChangeText={setStockQuantity}
              textAlign="right"
              placeholder="تعداد عدد"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={saveProductChanges}
                disabled={isSaving}
              >
                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>ذخیره تغییرات</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setEditingProduct(null)}
              >
                <Text style={[styles.cancelModalText, { color: colors.textSecondary }]}>انصراف</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Variable Product Modal */}
      <Modal visible={!!variableProduct} transparent animationType="slide" onRequestClose={() => setVariableProduct(null)}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalContent, { maxHeight: '85%', backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setVariableProduct(null)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>متغیرهای محصول</Text>
            </View>

            <Text style={[styles.modalProductName, { color: colors.textSecondary }]} numberOfLines={2}>
              {variableProduct?.name}
            </Text>

            {isLoadingVariations ? (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ ...FONTS.medium, marginTop: 10, color: colors.textMuted, fontSize: 13 }}>
                  در حال بارگذاری متغیرها...
                </Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {variations.length === 0 ? (
                  <Text style={{ ...FONTS.regular, textAlign: 'center', padding: 20, color: colors.textMuted }}>
                    متغیری یافت نشد.
                  </Text>
                ) : (
                  variations.map((v) => {
                    const attrText =
                      v.attributes.map((a) => a.name + ': ' + a.option).join(' | ') || 'متغیر #' + v.id;
                    return (
                      <View
                        key={v.id}
                        style={[styles.variationRow, { backgroundColor: colors.surfaceAlt, borderColor: colors.cardBorder }]}
                      >
                        <View style={{ flex: 1, alignItems: 'flex-end', marginRight: 10 }}>
                          <Text style={[styles.variationTitle, { color: colors.text }]}>{attrText}</Text>
                          <Text style={[styles.variationPrice, { color: colors.success }]}>
                            {formatPrice(v.price || v.regular_price, activeStore?.currencySymbol)}
                          </Text>
                          <Text style={[styles.variationStock, { color: colors.textMuted }]}>
                            {v.stock_quantity !== null ? 'موجودی: ' + toPersianDigits(v.stock_quantity) : 'نامحدود'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={[styles.varEditBtn, { backgroundColor: colors.primarySoft }]}
                          onPress={() => openEditSingleVariation(v)}
                        >
                          <Edit3 size={14} color={colors.primary} />
                          <Text style={[styles.varEditText, { color: colors.primaryText }]}>ویرایش</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Edit Single Variation Modal */}
      <Modal visible={!!editingVariation} transparent animationType="fade" onRequestClose={() => setEditingVariation(null)}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setEditingVariation(null)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>ویرایش متغیر کالا</Text>
            </View>

            <Text style={[styles.modalProductName, { color: colors.textSecondary }]}>
              {editingVariation?.attributes.map((a) => a.name + ': ' + a.option).join(' | ')}
            </Text>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
              قیمت عادی ({activeStore?.currencySymbol || 'تومان'})
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              value={varRegularPrice}
              onChangeText={setVarRegularPrice}
              textAlign="right"
              placeholder="قیمت عادی"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>قیمت حراج / فروش ویژه</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              value={varSalePrice}
              onChangeText={setVarSalePrice}
              textAlign="right"
              placeholder="اختیاری"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>موجودی انبار</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              keyboardType="numeric"
              value={varStockQuantity}
              onChangeText={setVarStockQuantity}
              textAlign="right"
              placeholder="تعداد عدد"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={saveVariationChanges}
                disabled={isSavingVar}
              >
                {isSavingVar ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>ذخیره تغییرات</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setEditingVariation(null)}
              >
                <Text style={[styles.cancelModalText, { color: colors.textSecondary }]}>انصراف</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  iconActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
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
  searchIconBtn: { padding: 5 },
  searchInput: {
    ...FONTS.regular,
    flex: 1,
    fontSize: 13,
    paddingHorizontal: 6,
  },
  quickFilterWrapper: {
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  quickFilterList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickChipText: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  bulkBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  bulkBannerText: {
    ...FONTS.bold,
    fontSize: 12,
  },
  bulkCancelText: {
    ...FONTS.bold,
    fontSize: 12,
  },
  categoryName: {
    ...FONTS.regular,
    fontSize: 11,
    textAlign: 'right',
    marginBottom: 4,
  },
  filterSectionTitle: {
    ...FONTS.bold,
    fontSize: 13,
    textAlign: 'right',
    marginTop: 12,
    marginBottom: 8,
  },
  filterOptionsGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  filterOptionChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterOptionText: {
    ...FONTS.semibold,
    fontSize: 12,
  },
  resetBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  resetBtnText: {
    ...FONTS.bold,
    color: '#fff',
    fontSize: 12,
  },
  listContent: {
    padding: 16,
    paddingTop: 10,
  },
  productCard: {
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoContainer: {
    flex: 1,
    alignItems: 'flex-end',
    marginRight: 12,
  },
  productName: {
    ...FONTS.bold,
    fontSize: 14,
    textAlign: 'right',
    marginBottom: 4,
    flex: 1,
  },
  variableBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  variableBadgeText: {
    ...FONTS.bold,
    fontSize: 10,
  },
  priceRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginVertical: 4,
  },
  priceValue: {
    ...FONTS.extrabold,
    fontSize: 14,
  },
  oldPrice: {
    ...FONTS.regular,
    fontSize: 12,
    textDecorationLine: 'line-through',
    marginRight: 8,
  },
  stockBadgeRow: { marginTop: 4 },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  stockBadgeText: {
    ...FONTS.semibold,
    fontSize: 11,
  },
  productImage: {
    width: 68,
    height: 68,
    borderRadius: 12,
  },
  noImage: {
    width: 68,
    height: 68,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickEditBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  quickEditText: {
    ...FONTS.bold,
    fontSize: 12,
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
    fontSize: 15,
    marginTop: 10,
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
    padding: 20,
  },
  modalContent: {
    borderRadius: 22,
    padding: 20,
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
  modalProductName: {
    ...FONTS.semibold,
    fontSize: 13,
    textAlign: 'right',
    marginBottom: 12,
  },
  modalLabel: {
    ...FONTS.semibold,
    fontSize: 12,
    textAlign: 'right',
    marginBottom: 6,
    marginTop: 6,
  },
  modalInput: {
    ...FONTS.regular,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 6,
  },
  modalActions: {
    flexDirection: 'row-reverse',
    gap: 10,
    marginTop: 14,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    ...FONTS.bold,
    color: '#fff',
    fontSize: 13,
  },
  cancelModalText: {
    ...FONTS.semibold,
    fontSize: 13,
  },
  variationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  variationTitle: {
    ...FONTS.bold,
    fontSize: 13,
    textAlign: 'right',
  },
  variationPrice: {
    ...FONTS.bold,
    fontSize: 13,
    marginTop: 3,
  },
  variationStock: {
    ...FONTS.regular,
    fontSize: 11,
    marginTop: 2,
  },
  varEditBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  varEditText: {
    ...FONTS.bold,
    fontSize: 12,
  },
});
