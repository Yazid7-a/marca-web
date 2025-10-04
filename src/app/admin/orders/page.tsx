import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic"; // siempre fresco

export default async function OrdersAdminPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-4">Pedidos</h1>

      {orders.length === 0 ? (
        <p className="opacity-70">No hay pedidos.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-4">Fecha</th>
                <th className="py-2 pr-4">Session</th>
                <th className="py-2 pr-4">Estado</th>
                <th className="py-2 pr-4">Importe</th>
                <th className="py-2 pr-4">Moneda</th>
                <th className="py-2 pr-4">Stock ajustado</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b">
                  <td className="py-2 pr-4">
                    {new Date(o.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2 pr-4">{o.sessionId}</td>
                  <td className="py-2 pr-4">{o.status}</td>
                  <td className="py-2 pr-4">{Number(o.amount).toFixed(2)}</td>
                  <td className="py-2 pr-4">{o.currency}</td>
                  <td className="py-2 pr-4">{o.stockAdjusted ? "Sí" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
