import { ListSkeleton } from "@/components/owner/skeleton";

/** Tampil seketika saat pindah halaman dashboard, sebelum datanya sampai. */
export default function DashboardLoading() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="w-full max-w-xl flex-1 px-4 pt-5 pb-8 lg:px-8 lg:pt-8">
        <ListSkeleton rows={3} />
      </div>
    </div>
  );
}
