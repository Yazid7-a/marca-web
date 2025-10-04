import Link from "next/link";
import { prisma } from "@/lib/db";
import {
  Key,
  ReactElement,
  JSXElementConstructor,
  ReactNode,
  ReactPortal,
} from "react";

export default async function TiendaPage() {
  const products = await prisma.product.findMany({
    include: { images: { orderBy: { position: "asc" } } },
    orderBy: { createdAt: "desc" },
    take: 24,
  });

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Tienda</h1>
      {products.length === 0 ? (
        <p className="opacity-70">
          No hay productos. Ejecuta <code>npm run db:seed</code>.
        </p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map(
            (p: {
              images: any[];
              id: Key | null | undefined;
              slug: any;
              title:
                | string
                | number
                | bigint
                | boolean
                | ReactElement<unknown, string | JSXElementConstructor<any>>
                | Iterable<ReactNode>
                | ReactPortal
                | Promise<
                    | string
                    | number
                    | bigint
                    | boolean
                    | ReactPortal
                    | ReactElement<unknown, string | JSXElementConstructor<any>>
                    | Iterable<ReactNode>
                    | null
                    | undefined
                  >
                | null
                | undefined;
              price: any;
              currency:
                | string
                | number
                | bigint
                | boolean
                | ReactElement<unknown, string | JSXElementConstructor<any>>
                | Iterable<ReactNode>
                | ReactPortal
                | Promise<
                    | string
                    | number
                    | bigint
                    | boolean
                    | ReactPortal
                    | ReactElement<unknown, string | JSXElementConstructor<any>>
                    | Iterable<ReactNode>
                    | null
                    | undefined
                  >
                | null
                | undefined;
            }) => {
              const img = p.images[0];
              return (
                <Link
                  key={p.id}
                  href={`/tienda/${p.slug}`}
                  className="group block"
                >
                  {img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img.url}
                      alt={img.alt ?? p.title}
                      className="aspect-square w-full object-cover rounded-xl border"
                    />
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm">{p.title}</span>
                    <span className="text-sm font-medium">
                      {Number(p.price).toFixed(2)} {p.currency}
                    </span>
                  </div>
                </Link>
              );
            }
          )}
        </div>
      )}
    </main>
  );
}
