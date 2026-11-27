import { WooOrder } from '../types';

// تبدیل ارقام انگلیسی به فارسی
export function toPersianDigits(n: number | string | undefined | null): string {
  if (n === undefined || n === null) return '';
  const str = n.toString();
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/[0-9]/g, (w) => persianDigits[+w]);
}

// تبدیل ارقام فارسی و عربی به انگلیسی (برای ارسال دقیق به API)
export function toEnglishDigits(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return '';
  return input
    .toString()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[,،\s]/g, '');
}

// فرمت‌بندی ۳ رقم ۳ رقم قیمت
export function formatPrice(price: string | number | undefined | null, currency: string = 'تومان'): string {
  if (price === undefined || price === null || price === '') return '۰ ' + currency;
  const num = Math.round(Number(toEnglishDigits(price)));
  if (isNaN(num)) return price.toString() + ' ' + currency;
  const formatted = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return toPersianDigits(formatted) + ' ' + currency;
}

// فرمت فشرده عدد برای محورهای نمودار
export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000_000) return toPersianDigits((num / 1_000_000_000).toFixed(1)) + 'B';
  if (num >= 1_000_000) return toPersianDigits((num / 1_000_000).toFixed(1)) + 'M';
  if (num >= 1_000) return toPersianDigits(Math.round(num / 1_000)) + 'K';
  return toPersianDigits(Math.round(num));
}

// ترجمه وضعیت‌های سفارش به فارسی
export function getOrderStatusTitle(
  status: string,
  isDark: boolean = false
): { title: string; color: string; bg: string } {
  switch (status.toLowerCase()) {
    case 'processing':
      return {
        title: 'در حال انجام',
        color: isDark ? '#34D399' : '#16a34a',
        bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#dcfce7',
      };
    case 'completed':
      return {
        title: 'تکمیل شده',
        color: isDark ? '#60A5FA' : '#2563eb',
        bg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#dbeafe',
      };
    case 'pending':
      return {
        title: 'در انتظار پرداخت',
        color: isDark ? '#FBBF24' : '#d97706',
        bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7',
      };
    case 'on-hold':
      return {
        title: 'در انتظار بررسی',
        color: isDark ? '#A78BFA' : '#9333ea',
        bg: isDark ? 'rgba(139, 92, 246, 0.16)' : '#f3e8ff',
      };
    case 'cancelled':
      return {
        title: 'لغو شده',
        color: isDark ? '#F87171' : '#dc2626',
        bg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2',
      };
    case 'refunded':
      return {
        title: 'مسترد شده',
        color: isDark ? '#94A3B8' : '#64748b',
        bg: isDark ? 'rgba(148, 163, 184, 0.16)' : '#f1f5f9',
      };
    case 'failed':
      return {
        title: 'ناموفق',
        color: isDark ? '#FCA5A5' : '#b91c1c',
        bg: isDark ? 'rgba(239, 68, 68, 0.18)' : '#fee2e2',
      };
    default:
      return {
        title: status,
        color: isDark ? '#CBD5E1' : '#475569',
        bg: isDark ? 'rgba(148, 163, 184, 0.14)' : '#f1f5f9',
      };
  }
}

// فرمت تاریخ شمسی و ساعت
export function formatPersianDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const time = date.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    const formattedDate = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
    return toPersianDigits(formattedDate) + ' - ' + toPersianDigits(time);
  } catch (e) {
    return dateString;
  }
}

// فرمت کوتاه تاریخ شمسی برای نمودار (مثلاً ۱۵ آبان)
export function formatShortPersianDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const formatted = new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      day: 'numeric',
    }).format(date);
    return toPersianDigits(formatted);
  } catch {
    return dateString;
  }
}

// پاک‌سازی تگ‌های HTML (برای نمایش دیدگاه‌ها)
export function stripHtml(html: string | undefined | null): string {
  if (!html) return '';
  return html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
}

// ساخت لینک واتساپ استاندارد با فرمت بین‌المللی ایران
export function formatWhatsAppUrl(phone: string, text?: string): string | null {
  let clean = toEnglishDigits(phone).replace(/[^0-9]/g, '');
  if (!clean) return null;
  if (clean.startsWith('00')) {
    clean = clean.slice(2);
  } else if (clean.startsWith('0')) {
    clean = '98' + clean.slice(1);
  } else if (clean.startsWith('9') && clean.length === 10) {
    clean = '98' + clean;
  }
  const encodedText = text ? '?text=' + encodeURIComponent(text) : '';
  return `https://wa.me/${clean}${encodedText}`;
}

// تولید HTML استاندارد و شکیل فاکتور رسمی PDF
export function generateInvoiceHtml(order: WooOrder, storeName: string, currency: string = 'تومان'): string {
  const customerName = `${order.billing?.first_name || ''} ${order.billing?.last_name || ''}`.trim() || 'مشتری گرامی';
  const address = [
    order.shipping?.state || order.billing?.state,
    order.shipping?.city || order.billing?.city,
    order.shipping?.address_1 || order.billing?.address_1,
  ]
    .filter(Boolean)
    .join('، ');
  const postcode = order.shipping?.postcode || order.billing?.postcode || '';
  const statusInfo = getOrderStatusTitle(order.status, false);

  const rowsHtml = (order.line_items || [])
    .map(
      (item, index) => `
      <tr>
        <td>${toPersianDigits(index + 1)}</td>
        <td style="text-align:right;font-weight:600;">${item.name}</td>
        <td>${toPersianDigits(item.quantity)}</td>
        <td>${formatPrice(item.price, currency)}</td>
        <td style="font-weight:700;">${formatPrice(item.total, currency)}</td>
      </tr>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; }
    body { margin: 0; padding: 28px; color: #0f172a; background: #fff; font-size: 13px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px; }
    .brand h1 { margin: 0; font-size: 20px; color: #1e3a8a; }
    .brand p { margin: 4px 0 0; color: #64748b; font-size: 12px; }
    .meta { text-align: left; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: bold; background: ${statusInfo.bg}; color: ${statusInfo.color}; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin-bottom: 18px; }
    .box h3 { margin: 0 0 8px; font-size: 13px; color: #1e293b; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    .grid { display: flex; justify-content: space-between; gap: 16px; }
    .grid div { flex: 1; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    th { background: #1e3a8a; color: #fff; padding: 10px 8px; font-size: 12px; }
    td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; }
    .totals { width: 280px; margin-right: auto; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; }
    .total-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px; }
    .grand-total { border-top: 2px solid #cbd5e1; margin-top: 6px; padding-top: 8px; font-size: 15px; font-weight: bold; color: #16a34a; }
    .footer { text-align: center; margin-top: 30px; color: #94a3b8; font-size: 11px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>${storeName}</h1>
      <p>صورت‌حساب رسمی فروش کالا</p>
    </div>
    <div class="meta">
      <div style="font-size:15px;font-weight:bold;margin-bottom:4px;">شماره فاکتور: #${toPersianDigits(order.number || order.id)}</div>
      <div style="color:#64748b;margin-bottom:6px;">تاریخ: ${formatPersianDate(order.date_created)}</div>
      <span class="badge">${statusInfo.title}</span>
    </div>
  </div>

  <div class="box">
    <h3>مشخصات خریدار و ارسال</h3>
    <div class="grid">
      <div>
        <div><strong>نام خریدار:</strong> ${customerName}</div>
        <div style="margin-top:4px;"><strong>تلفن تماس:</strong> ${toPersianDigits(order.billing?.phone || '---')}</div>
        <div style="margin-top:4px;"><strong>روش پرداخت:</strong> ${order.payment_method_title || 'آنلاین'}</div>
      </div>
      <div>
        <div><strong>نشانی تحویل:</strong> ${address || 'ثبت نشده'}</div>
        ${postcode ? `<div style="margin-top:4px;"><strong>کد پستی:</strong> ${toPersianDigits(postcode)}</div>` : ''}
      </div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:45px;">ردیف</th>
        <th style="text-align:right;">شرح کالا / خدمات</th>
        <th style="width:60px;">تعداد</th>
        <th style="width:110px;">فی واحد</th>
        <th style="width:120px;">مبلغ کل</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row">
      <span>هزینه ارسال:</span>
      <span>${formatPrice(order.shipping_total, currency)}</span>
    </div>
    ${Number(order.discount_total || 0) > 0 ? `<div class="total-row"><span>تخفیف:</span><span>${formatPrice(order.discount_total, currency)}</span></div>` : ''}
    <div class="total-row">
      <span>مالیات:</span>
      <span>${formatPrice(order.total_tax, currency)}</span>
    </div>
    <div class="total-row grand-total">
      <span>مبلغ قابل پرداخت:</span>
      <span>${formatPrice(order.total, currency)}</span>
    </div>
  </div>

  <div class="footer">
    از خرید و اعتماد شما سپاسگزاریم — ${storeName}
  </div>
</body>
</html>`;
}

// تولید HTML برچسب پستی آماده چاپ (A5 / حرارتی)
export function generateShippingLabelHtml(order: WooOrder, storeName: string, storeUrl: string): string {
  const receiverName = `${order.shipping?.first_name || order.billing?.first_name || ''} ${order.shipping?.last_name || order.billing?.last_name || ''}`.trim() || 'گیرنده';
  const phone = order.shipping?.phone || order.billing?.phone || '---';
  const address = [
    order.shipping?.state || order.billing?.state,
    order.shipping?.city || order.billing?.city,
    order.shipping?.address_1 || order.billing?.address_1,
  ]
    .filter(Boolean)
    .join('، ');
  const postcode = order.shipping?.postcode || order.billing?.postcode || '---';

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; font-family: Tahoma, Arial, sans-serif; }
    body { margin: 0; padding: 20px; background: #fff; color: #000; }
    .label-box { border: 3px solid #0f172a; border-radius: 12px; padding: 18px; max-width: 520px; margin: 0 auto; }
    .top { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px dashed #94a3b8; padding-bottom: 12px; margin-bottom: 14px; }
    .order-tag { font-size: 18px; font-weight: bold; background: #0f172a; color: #fff; padding: 6px 14px; border-radius: 8px; }
    .section { margin-bottom: 14px; padding: 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; }
    .section-title { font-size: 12px; color: #475569; margin-bottom: 6px; font-weight: bold; }
    .row { font-size: 14px; line-height: 1.7; }
    .big-phone { font-size: 16px; font-weight: bold; letter-spacing: 1px; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="label-box">
    <div class="top">
      <div>
        <div style="font-size:16px;font-weight:bold;">برچسب ارسال مرسوله پستی</div>
        <div style="font-size:12px;color:#64748b;margin-top:2px;">تاریخ سفارش: ${formatPersianDate(order.date_created)}</div>
      </div>
      <div class="order-tag">#${toPersianDigits(order.number || order.id)}</div>
    </div>

    <div class="section">
      <div class="section-title">فرستنده:</div>
      <div class="row"><strong>${storeName}</strong> (${storeUrl})</div>
    </div>

    <div class="section" style="background:#fff;border:2px solid #0f172a;">
      <div class="section-title" style="color:#0f172a;">گیرنده:</div>
      <div class="row"><strong>نام و نام‌خانوادگی:</strong> ${receiverName}</div>
      <div class="row"><strong>نشانی دقیق:</strong> ${address || '---'}</div>
      <div class="row"><strong>کد پستی:</strong> ${toPersianDigits(postcode)}</div>
      <div class="big-phone">تلفن تماس: ${toPersianDigits(phone)}</div>
    </div>

    <div style="text-align:center;font-size:12px;color:#475569;margin-top:10px;">
      تعداد اقلام داخل بسته: ${toPersianDigits(order.line_items?.reduce((acc, i) => acc + i.quantity, 0) || 0)} عدد | شکستنی / با احتیاط حمل شود
    </div>
  </div>
</body>
</html>`;
}
