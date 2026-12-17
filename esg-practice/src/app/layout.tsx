import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ESG 管理師資訊站",
  description: "定期彙整 ESG 管理師應該了解的最新法規、碳管理與永續揭露資訊",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
