"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { createClient } from "@supabase/supabase-js";
import { Upload, CheckCircle, Calculator, Layers, Send, Truck } from "lucide-react";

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

export default function PCBOrderPage() {
  const [width, setWidth] = useState<number>(100);
  const [height, setHeight] = useState<number>(100);
  const [quantity, setQuantity] = useState<number>(5);
  const [layers, setLayers] = useState<number>(1);
  const [color, setColor] = useState<string>("green");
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
    const colorFee = color === "green" ? 0 : 400;
    const rawTotal = baseSetupFee + areaCm2 * pricePerCm2 * quantity + colorFee;
    return Math.round(rawTotal / 50) * 50;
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
          dimensions: `${width}x${height} mm`,
          color: color,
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
    <div dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg p-6 md:p-8 border border-slate-100">
        <div className="flex items-center justify-between border-b pb-4 mb-6">
          <h1 className="text-2xl font-bold text-emerald-700 flex items-center gap-2">
            <Layers className="w-7 h-7" /> BDZ PCB - تصنيع اللوحات الإلكترونية
          </h1>
          <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-semibold">
            التوصيل 58 ولاية 🇩🇿
          </span>
        </div>

        {orderSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-8 text-center my-6">
            <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-emerald-800 mb-2">تم استلام طلبك بنجاح!</h2>
            <p className="text-slate-600 mb-6">
              سيقوم فريقنا الهندسي بمراجعة ملف Gerber والتواصل معك عبر الهاتف لتأكيد التصنيع والدفع.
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
            <div className="border-2 border-dashed border-emerald-400 rounded-xl p-6 text-center bg-emerald-50/40 mb-8">
              <input
                type="file"
                accept=".zip"
                onChange={handleFileUpload}
                className="hidden"
                id="gerber-upload"
              />
              <label htmlFor="gerber-upload" className="cursor-pointer flex flex-col items-center">
                <Upload className="w-12 h-12 text-emerald-600 mb-2" />
                <span className="text-lg font-semibold text-slate-700">
                  {fileName ? `الملف المرفوع: ${fileName}` : "اضغط هنا لرفع ملف التصميم (Gerber .ZIP)"}
                </span>
                <span className="text-xs text-slate-500 mt-1">يدعم ملفات KiCad و EasyEDA و Eagle</span>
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

            <h2 className="text-lg font-bold text-slate-700 mb-4">1. مواصفات اللوحة (PCB)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div>
                <label className="block text-sm font-medium mb-1">عدد الطبقات (Layers)</label>
                <select
                  value={layers}
                  onChange={(e) => setLayers(Number(e.target.value))}
                  className="w-full border rounded-lg p-2.5 bg-white"
                >
                  <option value={1}>طبقة واحدة (1 Layer)</option>
                  <option value={2}>طبقتان (2 Layers)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">الكمية (قطعة)</label>
                <select
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full border rounded-lg p-2.5 bg-white"
                >
                  {[5, 10, 15, 20, 30, 50].map((q) => (
                    <option key={q} value={q}>{q} قطع</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">الأبعاد بالمليمتر (الطول × العرض)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="w-1/2 border rounded-lg p-2.5"
                  />
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-1/2 border rounded-lg p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">لون القناع (Solder Mask)</label>
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full border rounded-lg p-2.5 bg-white"
                >
                  <option value="green">أخضر (قياسي)</option>
                  <option value="blue">أزرق (+400 دج)</option>
                  <option value="red">أحمر (+400 دج)</option>
                  <option value="black">أسود (+400 دج)</option>
                </select>
              </div>
            </div>

            <h2 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
              <Truck className="w-5 h-5 text-emerald-600" /> 2. معلومات الزبون والتوصيل
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div>
                <label className="block text-sm font-medium mb-1">الاسم واللقب</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: جمال بن علي"
                  className="w-full border rounded-lg p-2.5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">رقم الهاتف</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0550123456"
                  className="w-full border rounded-lg p-2.5 text-left"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">الولاية</label>
                <select
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                  className="w-full border rounded-lg p-2.5 bg-white"
                >
                  {WILAYAS.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Calculator className="w-8 h-8 text-emerald-400" />
                <div>
                  <p className="text-xs text-slate-400">
                    التصنيع: {calculatePCBPrice()} دج + التوصيل: {getShippingPrice()} دج
                  </p>
                  <p className="text-2xl font-bold text-emerald-400">
                    المجموع: {totalOrderPrice} دج
                  </p>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 text-white font-bold py-3 px-8 rounded-lg transition flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5" />
                {loading ? "جاري رفع الملف..." : "تأكيد وإرسال الطلب"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
