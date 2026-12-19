"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { createClient } from "@supabase/supabase-js";
import {
  Upload, CheckCircle, Calculator, Layers, Send, Truck,
  Cpu, ShieldCheck, Clock, PhoneCall, CreditCard, Sparkles
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const WILAYAS = [
  "01 - أدرار", "02 - الشلف", "03 - الأغواط", "04 - أم البواقي", "05 - باتنة",
  "06 - بجاية", "07 - بسكرة", "08 - بشار", "09 - البليدة", "10 - البويرة",
  "11 - تمنراست", "12 - تبسة", "13 - تلمسان", "14 - تيارت", "15 - تيزي وزو",
  "16 - الجزائر", "17 - الجلفة", "18 - جيجل", "19 - سطيف", "20 - سعيدة",
  "21 - سكيكدة", "22 - سيدي بلعباس", "23 - عنابة", "24 - قالمة", "25 - قسنطينة",
  "26 - المدية", "27 - مستغانم", "28 - المسيلة", "29 - معسكر", "30 - ورقلة",
  "31 - وهران", "32 - البيض", "33 - إليزي", "34 - برج بوعريريج", "35 - بومرداس",
  "36 - الطارف", "37 - تندوف", "38 - تيسمسيلت", "39 - الوادي", "40 - خنشلة",
  "41 - سوق أهراس", "42 - تيبازة", "43 - ميلة", "44 - عين الدفلى", "45 - النعامة",
  "46 - عين تموشنت", "47 - غرداية", "48 - غليزان", "49 - تيميمون", "50 - برج باجي مختار",
  "51 - أولاد جلال", "52 - بني عباس", "53 - عين صالح", "54 - عين قزام", "55 - تقرت",
  "56 - جانت", "57 - المغير", "58 - المنيعة"
];

export default function NumidiaPCBPage() {
  const [width, setWidth] = useState<number>(100);
  const [height, setHeight] = useState<number>(100);
  const [quantity, setQuantity] = useState<number>(5);
  const [layers, setLayers] = useState<number>(1);
  const [thickness, setThickness] = useState<string>("1.6mm");
  const [material, setMaterial] = useState<string>("FR-4");
  const [color, setColor] = useState<string>("green");
  const [paymentMethod, setPaymentMethod] = useState<string>("BaridiMob / CCP");

  const [rawFile, setRawFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [detectedFiles, setDetectedFiles] = useState<string[]>([]);

  const [customerName, setCustomerName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [wilaya, setWilaya] = useState<string>("16 - الجزائر");
  const [loading, setLoading] = useState<boolean>(false);
  const [orderSuccess, setOrderSuccess] = useState<boolean>(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRawFile(file);
    setFileName(file.name);
    const zip = new JSZip();
    const contents = await zip.loadAsync(file);

    const filesList = Object.keys(contents.files).filter(
      (name) => !contents.files[name].dir
    );
    setDetectedFiles(filesList);

    const hasBottomCopper = filesList.some((f) => f.toLowerCase().endsWith(".gbl"));
    setLayers(hasBottomCopper ? 2 : 1);
  };

  const getShippingPrice = () => {
    const code = parseInt(wilaya.split(" - ")[0]);
    if ([1, 8, 11, 33, 37, 49, 50, 52, 53, 54, 56].includes(code)) return 900;
    return 600;
  };

  const calculatePCBPrice = () => {
    const areaCm2 = (width / 10) * (height / 10);
    const baseSetupFee = 1000;
    const pricePerCm2 = layers === 2 ? 12 : 7;
    const materialDiscount = material === "Phenolic" ? -200 : 0;
    const colorFee = color === "green" ? 0 : 400;
    const rawTotal = baseSetupFee + areaCm2 * pricePerCm2 * quantity + colorFee + materialDiscount;
    return Math.max(1000, Math.round(rawTotal / 50) * 50);
  };

  const totalOrderPrice = calculatePCBPrice() + getShippingPrice();

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawFile) {
      alert("يرجى رفع ملف Gerber (.zip) أولاً!");
      return;
    }
    setLoading(true);

    try {
      const uniqueName = `${Date.now()}_${rawFile.name}`;
      const { error: uploadError } = await supabase.storage
        .from("gerber-files")
        .upload(uniqueName, rawFile);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("gerber-files")
        .getPublicUrl(uniqueName);

      const { error: dbError } = await supabase.from("orders").insert([
        {
          customer_name: customerName,
          phone: phone,
          wilaya: wilaya,
          layers: layers,
          quantity: quantity,
          dimensions: `${width}x${height} mm (${material} - ${thickness})`,
          color: `${color} | الدفع: ${paymentMethod}`,
          total_price: totalOrderPrice,
          file_url: publicUrlData.publicUrl,
        },
      ]);

      if (dbError) throw dbError;
      setOrderSuccess(true);
    } catch (err: any) {
      alert("حدث خطأ أثناء إرسال الطلب: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <header className="bg-slate-900 text-white shadow-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-500 p-2 rounded-lg">
              <Cpu className="w-6 h-6 text-slate-900" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-wide text-white">
                Numidia<span className="text-emerald-400">PCB</span>
              </span>
              <p className="text-[11px] text-slate-400">أول منصة لتصنيع الدوائر المطبوعة في الجزائر</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
            <a href="#order-form" className="hover:text-emerald-400 transition">اطلب الآن</a>
            <a href="#capabilities" className="hover:text-emerald-400 transition">قدرات المصنع</a>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full text-xs">
              التوصيل 58 ولاية 🇩🇿
            </span>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-10 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs px-3 py-1 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" /> تصنيع محلي سريع وعالي الدقة للمهندسين والطلبة
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold mb-3 leading-tight">
            حوّل تصميمك الإلكتروني إلى لوحة <span className="text-emerald-400">PCB</span> حقيقية
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-2xl mx-auto mb-8">
            ارفع ملف Gerber الخاص بك، احصل على تسعيرة فورية بالدينار الجزائري، واستلم لوحاتك جاهزة أمام باب منزلك في أي ولاية.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto text-right">
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-3">
              <Clock className="w-8 h-8 text-emerald-400 shrink-0" />
              <div>
                <h3 className="font-bold text-sm">سرعة التنفيذ</h3>
                <p className="text-xs text-slate-400">تصنيع النماذج الأولية خلال 24 إلى 48 ساعة</p>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-emerald-400 shrink-0" />
              <div>
                <h3 className="font-bold text-sm">فحص هندسي مجاني</h3>
                <p className="text-xs text-slate-400">مراجعة المسارات والثقوب قبل بدء الحفر</p>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-3">
              <Truck className="w-8 h-8 text-emerald-400 shrink-0" />
              <div>
                <h3 className="font-bold text-sm">شحن سريع ومضمون</h3>
                <p className="text-xs text-slate-400">توصيل لكل الولايات مع تتبع الطرد</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main id="order-form" className="max-w-4xl mx-auto px-4 -mt-6 mb-12">
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 border border-slate-200">
          {orderSuccess ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-8 text-center my-4">
              <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-emerald-800 mb-2">تم استلام طلبك في NumidiaPCB بنجاح!</h2>
              <p className="text-slate-600 mb-6">
                سيقوم فريقنا الهندسي بمراجعة ملف التصميم والاتصال بك عبر الهاتف لتأكيد التصنيع.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-emerald-700"
              >
                تقديم طلب جديد
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitOrder}>
              <div className="border-2 border-dashed border-emerald-500 rounded-xl p-6 text-center bg-emerald-50/40 mb-8 hover:bg-emerald-50/70 transition">
                <input
                  type="file"
                  accept=".zip"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="gerber-upload"
                />
                <label htmlFor="gerber-upload" className="cursor-pointer flex flex-col items-center">
                  <Upload className="w-12 h-12 text-emerald-600 mb-2" />
                  <span className="text-lg font-bold text-slate-800">
                    {fileName ? `الملف المرفوع: ${fileName}` : "اضغط هنا لرفع ملف التصميم (Gerber .ZIP)"}
                  </span>
                  <span className="text-xs text-slate-500 mt-1">يدعم ملفات KiCad و EasyEDA و Eagle و Proteus</span>
                </label>

                {detectedFiles.length > 0 && (
                  <div className="mt-4 text-right bg-white p-3 rounded-lg border text-xs text-slate-600">
                    <p className="font-bold text-emerald-700 mb-1 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" /> الملفات المكتشفة ({detectedFiles.length}):
                    </p>
                    <p className="truncate">{detectedFiles.join(" ، ")}</p>
                  </div>
                )}
              </div>

              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2">
                <Layers className="w-5 h-5 text-emerald-600" /> 1. المواصفات التقنية للوحة
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">نوع المادة (Material)</label>
                  <select
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full border rounded-lg p-2.5 bg-white text-sm"
                  >
                    <option value="FR-4">FR-4 فيبر جلاس (احترافي)</option>
                    <option value="Phenolic">باكيليت اقتصادي (-200 دج)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">عدد الطبقات (Layers)</label>
                  <select
                    value={layers}
                    onChange={(e) => setLayers(Number(e.target.value))}
                    className="w-full border rounded-lg p-2.5 bg-white text-sm"
                  >
                    <option value={1}>طبقة واحدة (1 Layer)</option>
                    <option value={2}>طبقتان (2 Layers)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">سمك اللوحة (Thickness)</label>
                  <select
                    value={thickness}
                    onChange={(e) => setThickness(e.target.value)}
                    className="w-full border rounded-lg p-2.5 bg-white text-sm"
                  >
                    <option value="1.6mm">1.6 mm (قياسي)</option>
                    <option value="1.0mm">1.0 mm (رقيق)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الكمية (قطعة)</label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full border rounded-lg p-2.5 bg-white text-sm"
                  >
                    {[5, 10, 15, 20, 30, 50].map((q) => (
                      <option key={q} value={q}>{q} قطع</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الأبعاد بالمليمتر (طول × عرض)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={width}
                      onChange={(e) => setWidth(Number(e.target.value))}
                      className="w-1/2 border rounded-lg p-2.5 text-sm"
                    />
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={height}
                      onChange={(e) => setHeight(Number(e.target.value))}
                      className="w-1/2 border rounded-lg p-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">لون القناع (Solder Mask)</label>
                  <select
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full border rounded-lg p-2.5 bg-white text-sm"
                  >
                    <option value="green">أخضر (قياسي)</option>
                    <option value="blue">أزرق (+400 دج)</option>
                    <option value="red">أحمر (+400 دج)</option>
                    <option value="black">أسود (+400 دج)</option>
                  </select>
                </div>
              </div>

              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2">
                <CreditCard className="w-5 h-5 text-emerald-600" /> 2. التوصيل وطريقة الدفع
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الاسم واللقب</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: جمال بن علي"
                    className="w-full border rounded-lg p-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">رقم الهاتف (يفضل واتساب)</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0550123456"
                    className="w-full border rounded-lg p-2.5 text-left text-sm"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الولاية</label>
                  <select
                    value={wilaya}
                    onChange={(e) => setWilaya(e.target.value)}
                    className="w-full border rounded-lg p-2.5 bg-white text-sm"
                  >
                    {WILAYAS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">طريقة الدفع المفضلة</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full border rounded-lg p-2.5 bg-white text-sm"
                  >
                    <option value="BaridiMob / CCP">تحويل بريدي موب (BaridiMob / CCP)</option>
                    <option value="COD">الدفع عند الاستلام (للكميات الصغيرة)</option>
                  </select>
                </div>
              </div>

              {paymentMethod === "BaridiMob / CCP" && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6 text-xs text-amber-800">
                  <strong>ملاحظة الدفع:</strong> بعد إرسال الطلب ومراجعة ملفك هندسياً، سنرسل لك رقم RIP / CCP لتأكيد الدفع وبدء التصنيع مباشرة.
                </div>
              )}

              <div className="bg-slate-900 text-white rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Calculator className="w-9 h-9 text-emerald-400" />
                  <div>
                    <p className="text-xs text-slate-400">
                      التصنيع: {calculatePCBPrice()} دج + التوصيل: {getShippingPrice()} دج
                    </p>
                    <p className="text-2xl font-extrabold text-emerald-400">
                      الإجمالي: {totalOrderPrice} دج
                    </p>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 text-white font-bold py-3.5 px-8 rounded-lg transition flex items-center justify-center gap-2 shadow-lg"
                >
                  <Send className="w-5 h-5" />
                  {loading ? "جاري رفع الملف..." : "تأكيد وإرسال الطلب"}
                </button>
              </div>
            </form>
          )}
        </div>

        <section id="capabilities" className="mt-10 bg-white rounded-2xl p-6 border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4">قدرات التصنيع القياسية في NumidiaPCB</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-sm">
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="text-xs text-slate-500">أقل عرض مسار</p>
              <p className="font-bold text-slate-800 mt-1">0.2 mm (8 mil)</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="text-xs text-slate-500">أصغر قطر ثقب</p>
              <p className="font-bold text-slate-800 mt-1">0.4 mm</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="text-xs text-slate-500">أقصى أبعاد للوحة</p>
              <p className="font-bold text-slate-800 mt-1">300 × 300 mm</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="text-xs text-slate-500">سمك النحاس</p>
              <p className="font-bold text-slate-800 mt-1">1 oz (35 µm)</p>
            </div>
          </div>
        </section>
      </main>

      <a
        href="tel:0550000000"
        className="fixed bottom-5 left-5 bg-emerald-600 hover:bg-emerald-700 text-white p-3.5 rounded-full shadow-xl flex items-center gap-2 text-sm font-bold z-50"
      >
        <PhoneCall className="w-5 h-5" /> <span className="hidden md:inline">الدعم الفني</span>
      </a>
    </div>
  );
}
