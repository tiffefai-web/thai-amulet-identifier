import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ส่องพระเครื่อง AI - ระบบตรวจและวิเคราะห์พระเครื่องไทยอัจฉริยะ",
  description: "ตรวจวิเคราะห์พระเครื่องไทยด้วย AI ค้นพบชื่อพระ วัด ปีที่สร้าง เนื้อพระ พุทธคุณ ประวัติ และราคาประเมินเบื้องต้นในทันทีด้วยระบบปัญญาประดิษฐ์ที่ปลอดภัยและรวดเร็ว",
  keywords: ["พระเครื่อง", "ตรวจพระเครื่อง", "ส่องพระ", "เบญจภาคี", "สมเด็จวัดระฆัง", "หลวงปู่ทวด", "วิเคราะห์พระเครื่อง AI", "เช่าบูชาพระ"],
  authors: [{ name: "Antigravity Team" }],
  openGraph: {
    title: "ส่องพระเครื่อง AI - ระบบตรวจและวิเคราะห์พระเครื่องไทยอัจฉริยะ",
    description: "ตรวจวิเคราะห์พระเครื่องไทยด้วย AI ทราบประวัติและราคาประเมินเบื้องต้นในทันที",
    type: "website",
    locale: "th_TH",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

