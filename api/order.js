const COLORS = {
  black: 'أسود',
  brown: 'بني',
  havana: 'هافان',
  cumino: 'كموني',
};

const PRICES = {
  1: { products: 649, discount: 0, label: 'عرض القطعة الواحدة' },
  2: { products: 1260, discount: 40, label: 'عرض القطعتين' },
  3: { products: 1890, discount: 60, label: 'عرض الثلاث قطع' },
};

const SHIPPING = {
  'القاهرة': 70, 'الجيزة': 70,
  'الغربية': 80, 'الإسكندرية': 80, 'الإسماعيلية': 80, 'كفر الشيخ': 80,
  'أسوان': 80, 'أسيوط': 80, 'الأقصر': 80, 'البحيرة': 80, 'بني سويف': 80,
  'بورسعيد': 80, 'الدقهلية': 80, 'دمياط': 80, 'سوهاج': 80, 'الشرقية': 80,
  'الفيوم': 80, 'القليوبية': 80, 'قنا': 80, 'المنوفية': 80, 'المنيا': 80,
  'السويس': 100, 'البحر الأحمر': 120, 'جنوب سيناء': 120, 'مطروح': 120,
  'الغردقة': 120, 'شرم الشيخ': 120, 'العريش': 120, 'الوادي الجديد': 140,
};

const clean = (value, max = 500) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

function send(res, status, payload) {
  return res.status(status).json(payload);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'Method not allowed' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const supabaseKey = process.env.SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !supabaseKey) {
    return send(res, 500, { ok: false, error: 'Server configuration is incomplete' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};

  // Honeypot field used by the existing storefront to reject automated submissions.
  if (clean(body.hp, 200)) {
    return send(res, 400, { ok: false, error: 'Invalid submission' });
  }

  const name = clean(body.name, 120);
  const phone = clean(body.phone, 20).replace(/\D/g, '');
  const phone2 = clean(body.phone2, 20).replace(/\D/g, '');
  const gov = clean(body.gov, 80);
  const city = clean(body.city, 120);
  const address = clean(body.address, 500);
  const notes = clean(body.notes, 1000);
  const items = Array.isArray(body.items) ? body.items : [];
  const offer = Number(body.offer);

  if (name.length < 3 || !/^01[0125]\d{8}$/.test(phone) ||
      (phone2 && !/^01[0125]\d{8}$/.test(phone2)) ||
      !Object.prototype.hasOwnProperty.call(SHIPPING, gov) ||
      city.length < 2 || address.length < 10 ||
      !PRICES[offer] || items.length !== offer || offer < 1 || offer > 3) {
    return send(res, 400, { ok: false, error: 'Please check the order details' });
  }

  const normalizedItems = [];
  for (const item of items) {
    const color = item && clean(item.color, 20);
    const size = Number(item && item.size);
    if (!Object.prototype.hasOwnProperty.call(COLORS, color) || ![41, 42, 43, 44, 45].includes(size)) {
      return send(res, 400, { ok: false, error: 'Invalid product selection' });
    }
    normalizedItems.push({ color, size });
  }

  const pricing = PRICES[offer];
  const shipping = SHIPPING[gov];
  const total = pricing.products + shipping;
  const now = new Date();
  const orderId = `CLG-${now.getTime()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  // Column names below intentionally match the Arabic names in the Supabase table.
  const row = {
    'رقم الطلب': orderId,
    'تاريخ الطلب': now.toISOString(),
    'اسم العميل': name,
    'رقم الموبايل': phone,
    'رقم موبايل إضافي': phone2 || null,
    'المحافظة': gov,
    'المدينة / المنطقة': city,
    'العنوان بالتفصيل': address,
    'ملاحظات العميل': notes || null,
    'العرض المختار': pricing.label,
    'عدد القطع': offer,
    'لون القطعة الأولى': COLORS[normalizedItems[0].color],
    'مقاس القطعة الأولى': normalizedItems[0].size,
    'لون القطعة الثانية': normalizedItems[1] ? COLORS[normalizedItems[1].color] : null,
    'مقاس القطعة الثانية': normalizedItems[1] ? normalizedItems[1].size : null,
    'لون القطعة الثالثة': normalizedItems[2] ? COLORS[normalizedItems[2].color] : null,
    'مقاس القطعة الثالثة': normalizedItems[2] ? normalizedItems[2].size : null,
    'قيمة المنتجات': pricing.products,
    'قيمة الخصم': pricing.discount,
    'مصاريف الشحن': shipping,
    'الإجمالي النهائي': total,
    'حالة الطلب': 'جديد',
  };

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/orders`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });

    if (!response.ok) {
      const details = await response.text();
      console.error('Supabase order insert failed:', response.status, details);
      return send(res, 502, { ok: false, error: 'Order could not be saved' });
    }

    return send(res, 200, { ok: true, orderId, total });
  } catch (error) {
    console.error('Order API error:', error);
    return send(res, 502, { ok: false, error: 'Order could not be saved' });
  }
};
