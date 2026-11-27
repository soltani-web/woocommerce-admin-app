import axios, { AxiosInstance } from 'axios';
import { encode } from 'base-64';
import {
  StoreConfig,
  WooProduct,
  WooVariation,
  WooOrder,
  WooOrderNote,
  WooCustomer,
  WooCoupon,
  WooReview,
  DashboardStats,
  SalesPeriod,
  SalesChartPoint,
} from '../types';
import { formatShortPersianDate, toEnglishDigits } from '../utils/helpers';

export class WooCommerceService {
  private client: AxiosInstance;
  private store: StoreConfig;

  constructor(store: StoreConfig) {
    this.store = store;

    let baseUrl = store.url.trim();
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = 'https://' + baseUrl;
    }
    baseUrl = baseUrl.replace(/\/+$/, '');

    const authHeader = 'Basic ' + encode(store.consumerKey.trim() + ':' + store.consumerSecret.trim());

    this.client = axios.create({
      baseURL: baseUrl + '/wp-json/wc/v3',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });
  }

  // تست صحت اتصال و زمان پاسخ‌دهی فروشگاه
  async testConnection(): Promise<{ success: boolean; message: string; latencyMs?: number; systemStatus?: any }> {
    const start = Date.now();
    try {
      const response = await this.client.get('/system_status');
      const latencyMs = Date.now() - start;
      return {
        success: true,
        message: 'اتصال با موفقیت برقرار شد',
        latencyMs,
        systemStatus: response.data,
      };
    } catch (error: any) {
      console.error('WooCommerce connection error:', error?.response?.data || error.message);
      let errorMsg = 'خطا در اتصال به فروشگاه. لطفاً آدرس سایت و کلیدها را بررسی کنید.';
      if (error?.response?.data?.message) {
        errorMsg = error.response.data.message;
      }
      return { success: false, message: errorMsg };
    }
  }

  // آمار داشبورد + داده‌های نمودار فروش بر اساس بازه زمانی
  async getDashboardStats(period: SalesPeriod = 'month'): Promise<DashboardStats> {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const salesParams: Record<string, string> =
        period === 'today'
          ? { date_min: todayStr, date_max: todayStr }
          : { period };

      const [salesRes, ordersProcessingRes, ordersPendingRes, lowStockRes] = await Promise.all([
        this.client.get('/reports/sales', { params: salesParams }),
        this.client.get('/orders', { params: { status: 'processing', per_page: 1 } }),
        this.client.get('/orders', { params: { status: 'pending', per_page: 1 } }),
        this.client.get('/products', { params: { stock_status: 'outofstock', per_page: 1 } }),
      ]);

      const salesData = salesRes.data?.[0] || {};
      const processingTotal = parseInt(ordersProcessingRes.headers['x-wp-total'] || '0', 10);
      const pendingTotal = parseInt(ordersPendingRes.headers['x-wp-total'] || '0', 10);
      const lowStockTotal = parseInt(lowStockRes.headers['x-wp-total'] || '0', 10);

      // استخراج نقاط نمودار از فیلد totals گزارش فروش ووکامرس
      const rawTotals = salesData.totals || {};
      const chartPoints: SalesChartPoint[] = Object.keys(rawTotals)
        .sort()
        .map((dateKey) => {
          const entry = rawTotals[dateKey] || {};
          return {
            dateKey,
            label: formatShortPersianDate(dateKey),
            sales: Math.round(Number(entry.sales || 0)),
            orders: Number(entry.orders || 0),
          };
        });

      return {
        totalSales: salesData.total_sales || '0',
        netSales: salesData.net_sales || '0',
        averageSales: salesData.average_sales || '0',
        ordersCount: salesData.total_orders || 0,
        itemsSold: salesData.total_items || 0,
        pendingOrdersCount: pendingTotal,
        processingOrdersCount: processingTotal,
        lowStockCount: lowStockTotal,
        currencySymbol: this.store.currencySymbol || 'تومان',
        chartPoints,
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return {
        totalSales: '0',
        netSales: '0',
        averageSales: '0',
        ordersCount: 0,
        itemsSold: 0,
        pendingOrdersCount: 0,
        processingOrdersCount: 0,
        lowStockCount: 0,
        currencySymbol: this.store.currencySymbol || 'تومان',
        chartPoints: [],
      };
    }
  }

  // سفارشات
  async getOrders(params?: { status?: string; search?: string; page?: number; per_page?: number }): Promise<WooOrder[]> {
    const response = await this.client.get('/orders', {
      params: {
        page: params?.page || 1,
        per_page: params?.per_page || 20,
        status: params?.status === 'all' ? undefined : params?.status,
        search: params?.search,
      },
    });
    return response.data;
  }

  async getOrder(id: number): Promise<WooOrder> {
    const response = await this.client.get('/orders/' + id);
    return response.data;
  }

  async updateOrderStatus(id: number, status: string): Promise<WooOrder> {
    const response = await this.client.put('/orders/' + id, { status });
    return response.data;
  }

  async batchUpdateOrdersStatus(ids: number[], status: string): Promise<WooOrder[]> {
    const response = await this.client.post('/orders/batch', {
      update: ids.map((id) => ({ id, status })),
    });
    return response.data?.update || [];
  }

  async getOrderNotes(id: number): Promise<WooOrderNote[]> {
    const response = await this.client.get('/orders/' + id + '/notes');
    return response.data;
  }

  async addOrderNote(id: number, note: string, isCustomerNote: boolean = false): Promise<WooOrderNote> {
    const response = await this.client.post('/orders/' + id + '/notes', {
      note,
      customer_note: isCustomerNote,
    });
    return response.data;
  }

  // دسته‌بندی‌ها
  async getCategories(): Promise<{ id: number; name: string; count: number }[]> {
    const response = await this.client.get('/products/categories', {
      params: { per_page: 50, hide_empty: true },
    });
    return response.data;
  }

  // محصولات
  async getProducts(params?: {
    search?: string;
    category?: number | string;
    page?: number;
    per_page?: number;
    stock_status?: string;
    status?: string;
    orderby?: string;
    order?: 'asc' | 'desc';
    on_sale?: boolean;
    type?: string;
  }): Promise<WooProduct[]> {
    const response = await this.client.get('/products', {
      params: {
        page: params?.page || 1,
        per_page: params?.per_page || 20,
        search: params?.search,
        category: params?.category === 'all' || !params?.category ? undefined : params.category,
        stock_status: params?.stock_status === 'all' || !params?.stock_status ? undefined : params.stock_status,
        status: params?.status,
        orderby: params?.orderby || 'date',
        order: params?.order || 'desc',
        on_sale: params?.on_sale,
        type: params?.type === 'all' || !params?.type ? undefined : params.type,
      },
    });
    return response.data;
  }

  async updateProductPriceAndStock(
    id: number,
    data: { regular_price?: string; sale_price?: string; stock_quantity?: number | null; stock_status?: string; manage_stock?: boolean }
  ): Promise<WooProduct> {
    const cleanData = {
      ...data,
      regular_price: data.regular_price !== undefined ? toEnglishDigits(data.regular_price) : undefined,
      sale_price: data.sale_price !== undefined ? toEnglishDigits(data.sale_price) : undefined,
    };
    const response = await this.client.put('/products/' + id, cleanData);
    return response.data;
  }

  async batchUpdateProducts(
    updates: { id: number; regular_price?: string; sale_price?: string; stock_status?: string }[]
  ): Promise<WooProduct[]> {
    const response = await this.client.post('/products/batch', { update: updates });
    return response.data?.update || [];
  }

  async getProductVariations(productId: number): Promise<WooVariation[]> {
    const response = await this.client.get('/products/' + productId + '/variations', {
      params: { per_page: 50 },
    });
    return response.data;
  }

  async updateProductVariation(
    productId: number,
    variationId: number,
    data: { regular_price?: string; sale_price?: string; stock_quantity?: number | null; stock_status?: string }
  ): Promise<WooVariation> {
    const cleanData = {
      ...data,
      regular_price: data.regular_price !== undefined ? toEnglishDigits(data.regular_price) : undefined,
      sale_price: data.sale_price !== undefined ? toEnglishDigits(data.sale_price) : undefined,
    };
    const response = await this.client.put('/products/' + productId + '/variations/' + variationId, cleanData);
    return response.data;
  }

  async createProduct(data: any): Promise<WooProduct> {
    const response = await this.client.post('/products', data);
    return response.data;
  }

  // مشتریان
  async getCustomers(params?: { search?: string; page?: number; per_page?: number }): Promise<WooCustomer[]> {
    const response = await this.client.get('/customers', {
      params: {
        page: params?.page || 1,
        per_page: params?.per_page || 20,
        search: params?.search,
      },
    });
    return response.data;
  }

  // کدهای تخفیف (کوپن‌ها)
  async getCoupons(params?: { search?: string; page?: number; per_page?: number }): Promise<WooCoupon[]> {
    const response = await this.client.get('/coupons', {
      params: {
        page: params?.page || 1,
        per_page: params?.per_page || 25,
        search: params?.search,
      },
    });
    return response.data;
  }

  async createCoupon(data: {
    code: string;
    discount_type: 'percent' | 'fixed_cart';
    amount: string;
    description?: string;
    usage_limit?: number;
    minimum_amount?: string;
    date_expires?: string;
  }): Promise<WooCoupon> {
    const response = await this.client.post('/coupons', {
      ...data,
      amount: toEnglishDigits(data.amount),
      minimum_amount: data.minimum_amount ? toEnglishDigits(data.minimum_amount) : undefined,
    });
    return response.data;
  }

  async deleteCoupon(id: number): Promise<void> {
    await this.client.delete('/coupons/' + id, { params: { force: true } });
  }

  // دیدگاه‌های محصولات
  async getReviews(params?: { status?: string; page?: number; per_page?: number }): Promise<WooReview[]> {
    const response = await this.client.get('/products/reviews', {
      params: {
        page: params?.page || 1,
        per_page: params?.per_page || 25,
        status: params?.status === 'all' ? 'any' : params?.status,
      },
    });
    return response.data;
  }

  async updateReviewStatus(id: number, status: 'approved' | 'hold' | 'spam' | 'trash'): Promise<WooReview> {
    const response = await this.client.put('/products/reviews/' + id, { status });
    return response.data;
  }

  async deleteReview(id: number): Promise<void> {
    await this.client.delete('/products/reviews/' + id, { params: { force: true } });
  }
}
