import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Heat DSS - 열 운영 의사결정 지원",
  description: "열 공급 운영계획 추종, 위험 예측, 트리거 기반 추천 대시보드",
  icons: [],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-background antialiased">
        {children}
      </body>
    </html>
  );
}
