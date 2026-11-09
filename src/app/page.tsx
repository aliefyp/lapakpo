import { archivoScope } from "@/app/fonts";
import { Attribution } from "@/components/attribution";

export default function Home() {
  return (
    <div className={archivoScope}>
      <main className="flex flex-1 flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-semibold">Lapak PO</h1>
        <p className="mt-2 text-neutral-600">Pre-order UMKM homemade.</p>
      </main>
      <Attribution />
    </div>
  );
}
