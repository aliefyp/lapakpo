import { CopyButton } from "@/components/owner/copy-button";
import { primaryButton } from "@/components/owner/ui";

/** Pengganti tombol Google di browser dalam aplikasi, tempat Google menolak login. */
export function InAppNotice({ url }: { url: string }) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg leading-snug font-bold">
        Buka di Chrome atau Safari dulu
      </h2>
      <p className="text-ink-soft text-sm leading-relaxed">
        Google tidak mengizinkan daftar dari browser di dalam aplikasi seperti
        Instagram atau TikTok. Ketuk menu di pojok layar lalu pilih buka di
        browser, atau salin link ini dan tempel di Chrome atau Safari.
      </p>
      <p className="bg-field rounded-xl px-3 py-2.5 text-sm font-medium break-all select-all">
        {url}
      </p>
      <CopyButton
        text={url}
        label="Salin link"
        className={`${primaryButton} h-12 w-full text-base`}
      />
    </div>
  );
}
