/** Penanda field wajib: bintang merah, dibacakan "wajib" oleh pembaca layar. */
export function RequiredMark() {
  return (
    <>
      <span aria-hidden className="text-danger ml-0.5">
        *
      </span>
      <span className="sr-only"> (wajib)</span>
    </>
  );
}
