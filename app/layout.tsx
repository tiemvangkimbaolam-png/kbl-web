import type { Metadata } from 'next';
import './globals.css';
import Traffic from './components/traffic';
import {BASE,SHOP_OFFICIAL_NAME} from '@/lib/kbl/seo';
export const metadata: Metadata = {
  metadataBase:new URL(BASE),
  manifest:'/kbl.webmanifest',
  appleWebApp:{capable:true,title:'Kim Bảo Lâm',statusBarStyle:'default'},
  title: 'Tiệm Vàng Kim Bảo Lâm | Giá vàng hôm nay Tân Đông Hiệp & Trang sức',
  description: 'Bảng giá vàng 999.9, 980, 610 hôm nay tại Tân Đông Hiệp — Tiệm Vàng Kim Bảo Lâm (59/1 Nguyễn Thị Tươi, P. Tân Đông Hiệp, TP.HCM). Trang sức vàng chuẩn TCCS, cầm đồ lãi suất 1,5% và chi phí khác, tra cứu phiếu QR.',
  icons: { icon: '/kbl-logo.png', apple: '/kbl-app-192.png' },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: SHOP_OFFICIAL_NAME,
    images: [{ url: BASE + '/kbl-og-banner.jpg', width: 1200, height: 630, alt: SHOP_OFFICIAL_NAME }]
  }
};
export default function RootLayout({ children }: {
    children: React.ReactNode;
}) { return <html lang="vi"><body>{children}<Traffic/></body></html>; }
