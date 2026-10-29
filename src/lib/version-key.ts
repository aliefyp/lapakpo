/**
 * Kunci pendek yang berubah bila datanya berubah. Next menyimpan halaman yang baru ditinggalkan
 * dengan state-nya; form dengan isian tak terkontrol (`defaultValue`) lalu menampilkan nilai lama
 * saat dibuka lagi. Memasang ini sebagai `key` membuat form dibuat ulang dari data terbaru.
 */
export function versionKey(data: unknown): string {
  const text = JSON.stringify(data) ?? "";
  let hash = 5381;
  for (let i = 0; i < text.length; i++)
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}
