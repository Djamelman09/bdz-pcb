import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BDZ PCB - تصنيع اللوحات الإلكترونية في الجزائر",
  description: "منصة طلب وتصنيع لوحات الدوائر المطبوعة PCB مع التوصيل لـ 58 ولاية",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
