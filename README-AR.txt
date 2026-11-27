ملفات Clogs.eg بعد تجهيز الحفظ في Supabase

المحتويات:
- index.html: نفس واجهة الموقع، بدون تغيير تصميمها أو نموذج الطلب.
- api/order.js: يستقبل الطلب ويتحقق من البيانات ثم يحفظه في جدول public.orders.
- package.json: إزالة اعتماد Google القديم لأنه لم يعد مستخدمًا.
- supabase-setup.sql: سياسة تسمح بإضافة الطلبات فقط دون قراءة الطلبات.

إعدادات Vercel المطلوبة:
SUPABASE_URL
SUPABASE_ANON_KEY

يجب أن تكون القيم موجودة في Production وPreview وDevelopment.

إعداد Supabase:
1) افتح SQL Editor في مشروع Supabase.
2) افتح ملف supabase-setup.sql وانسخ محتواه إلى SQL Editor.
3) اضغط Run.

مهم:
- اسم الجدول المستخدم هو public.orders.
- أسماء الأعمدة العربية في api/order.js يجب أن تطابق أسماء أعمدة الجدول حرفيًا.
- لا تضع service_role key في الموقع أو في متغير SUPABASE_ANON_KEY.
- لا يتضمن هذا الأرشيف ملف بيانات حساب Google القديم أو أي مفتاح خاص.
- لن يبدأ الحفظ فعليًا إلا بعد رفع الملفات، وضبط متغيرات Vercel، وتنفيذ SQL، ثم اختبار طلب حقيقي.
