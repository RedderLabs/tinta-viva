import { DM_Sans, Familjen_Grotesk } from "next/font/google";
import "@tinta-viva/tokens/tokens.css";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const body = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});
const head = Familjen_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-head",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  title: "Tinta Viva — Calendario de bolsillo",
  description:
    "Un calendario de bolsillo con tinta hidrocrómica simulada y agenda: notas que se repiten, festivos de tu comunidad, exportar a Google Calendar y sincronización sin cuenta.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "Tinta Viva — Calendario de bolsillo",
    description: "Una gota cambia la imagen. Pruébalo en el navegador.",
    type: "website",
  },
};

// viewportFit "cover": la barra inferior del móvil respeta la zona segura (env(safe-area-inset-bottom)).
export const viewport = { themeColor: "#f5f2e9", viewportFit: "cover" };

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${body.variable} ${head.variable}`}>
      <body>{children}</body>
    </html>
  );
}
