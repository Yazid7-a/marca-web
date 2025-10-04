// src/app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Marca de ropa",
  description: "Tienda oficial",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-dvh flex flex-col">
        <header className="border-b">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="font-semibold text-lg">
              Marca
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/tienda" className="hover:opacity-80">
                Tienda
              </Link>
              <Link href="/carrito" className="hover:opacity-80">
                Carrito
              </Link>
              <Link href="/legal/privacidad" className="hover:opacity-80">
                Privacidad
              </Link>
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t">
          <div className="container mx-auto px-4 h-14 flex items-center justify-between text-sm">
            <span>© {new Date().getFullYear()} Marca</span>
            <div className="flex gap-4">
              <Link href="/legal/terminos" className="hover:opacity-80">
                Términos
              </Link>
              <Link href="/legal/cookies" className="hover:opacity-80">
                Cookies
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
