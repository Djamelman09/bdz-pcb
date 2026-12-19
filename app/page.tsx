"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://" + "vumldsxanshsawfxgfko" + ".supabase.co",
  "sb_publishable_z9DlHTIBAOmYLJz3jFRJaA_SzHrMWCW"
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
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-slate-900 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <span className="text-xl font-extrabold text-white">
              Numidia<span className="text-emerald-400">PCB</span>
            </span>
            <p className="text-xs text-slate-400">تصنيع الدوائر المطبوعة في الجزائر</p>
          </div>
          <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold">
            التوصيل 58 ولاية 🇩🇿
          </span>
        </div>
      </header>

      <section className="bg-slate-900 text-white py-8 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-extrabold mb-2">
            حوّل تصميمك الإلكتروني إلى لوحة <span className="text-emerald-400">PCB</span> حقيقية
          </h1>
          <p className="text-slate-300 text-sm mb-6">
            ارفع ملف Gerber، احصل على تسعيرة فورية بالدينار الجزائري، واستلم لوحاتك في ولايتك.
          </p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-slate-800 p-3 rounded-lg">⚡ تصنيع 24-48 ساعة</div>
            <div className="bg-slate-800 p-3 rounded-lg">🛡️ فحص هندسي مجاني</div>
            <div className="bg-slate-800 p-3 rounded-lg">🚚 شحن لكل الولايات</div>
          </div>
        </div>
      </section>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="bg-white rounded-xl shadow p-5 md:p-8 border border-slate-200">
          {orderSuccess ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center">
              <div className="text-4xl mb-2">✅</div>
              <h2 className="text-xl font-bold text-emerald-800 mb-2">تم استلام طلبك بنجاح!</h2>
              <p className="text-slate-600 text-sm mb-4">
                سيقوم فريقنا بمراجعة ملف التصميم والاتصال بك عبر الهاتف لتأكيد التصنيع.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="bg-emerald-600 text-white px-5 py-2 rounded-lg text-sm font-bold"
              >
                تقديم طلب جديد
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitOrder}>
              <div className="border-2 border-dashed border-emerald-500 rounded-xl p-5 text-center bg-emerald-50/40 mb-6">
                <input
                  type="file"
                  accept=".zip"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="gerber-upload"
                />
                <label htmlFor="gerber-upload" className="cursor-pointer block">
                  <div className="text-3xl mb-1">📁</div>
                  <span className="text-base font-bold text-slate-800 block">
                    {fileName ? `الملف المرفوع: ${fileName}` : "اضغط هنا لرفع ملف التصميم (Gerber .ZIP)"}
                  </span>
                  <span className="text-xs text-slate-500">يدعم KiCad و EasyEDA و Eagle و Proteus</span>
                </label>

                {detectedFiles.length > 0 && (
                  <div className="mt-3 text-right bg-white p-2.5 rounded border text-xs text-slate-600">
                    <p className="font-bold text-emerald-700 mb-1">
                      ✓ الملفات المكتشفة ({detectedFiles.length}):
                    </p>
                    <p className="truncate">{detectedFiles.join(" ، ")}</p>
                  </div>
                )}
              </div>

              <h2 className="text-base font-bold text-slate-800 mb-3 border-b pb-1">
                1. المواصفات التقنية للوحة
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">نوع المادة</label>
                  <select
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-white text-sm"
                  >
                    <option value="FR-4">FR-4 فيبر جلاس (احترافي)</option>
                    <option value="Phenolic">باكيليت اقتصادي (-200 دج)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">عدد الطبقات</label>
                  <select
                    value={layers}
                    onChange={(e) => setLayers(Number(e.target.value))}
                    className="w-full border rounded-lg p-2 bg-white text-sm"
                  >
                    <option value={1}>طبقة واحدة (1 Layer)</option>
                    <option value={2}>طبقتان (2 Layers)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">سمك اللوحة</label>
                  <select
                    value={thickness}
                    onChange={(e) => setThickness(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-white text-sm"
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
                    className="w-full border rounded-lg p-2 bg-white text-sm"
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
                      className="w-1/2 border rounded-lg p-2 text-sm"
                    />
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={height}
                      onChange={(e) => setHeight(Number(e.target.value))}
                      className="w-1/2 border rounded-lg p-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">لون القناع</label>
                  <select
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-white text-sm"
                  >
                    <option value="green">أخضر (قياسي)</option>
                    <option value="blue">أزرق (+400 دج)</option>
                    <option value="red">أحمر (+400 دج)</option>
                    <option value="black">أسود (+400 دج)</option>
                  </select>
                </div>
              </div>

              <h2 className="text-base font-bold text-slate-800 mb-3 border-b pb-1">
                2. التوصيل وطريقة الدفع
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الاسم واللقب</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: جمال بن علي"
                    className="w-full border rounded-lg p-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">رقم الهاتف</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0550123456"
                    className="w-full border rounded-lg p-2 text-left text-sm"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الولاية</label>
                  <select
                    value={wilaya}
                    onChange={(e) => setWilaya(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-white text-sm"
                  >
                    {WILAYAS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">طريقة الدفع</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-white text-sm"
                  >
                    <option value="BaridiMob / CCP">تحويل بريدي موب (BaridiMob / CCP)</option>
                    <option value="COD">الدفع عند الاستلام</option>
                  </select>
                </div>
              </div>

              <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-400">
                    التصنيع: {calculatePCBPrice()} دج + التوصيل: {getShippingPrice()} دج
                  </p>
                  <p className="text-xl font-extrabold text-emerald-400">
                    الإجمالي: {totalOrderPrice} دج
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 text-white font-bold py-3 px-6 rounded-lg text-sm"
                >
                  {loading ? "جاري الإرسال..." : "تأكيد وإرسال الطلب"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
