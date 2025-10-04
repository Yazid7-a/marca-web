import Link from "next/link";

export default function SuccessPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  const sessionId = searchParams?.session_id;

  return (
    <main className="container mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold mb-4">¡Gracias por tu compra!</h1>
      {sessionId ? (
        <p className="opacity-80 mb-6">ID de sesión: {sessionId}</p>
      ) : null}
      <Link
        href="/tienda"
        className="inline-block rounded-lg border px-4 py-2 hover:bg-black/5"
      >
        Volver a la tienda
      </Link>
    </main>
  );
}
