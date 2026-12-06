/**
 * Tautan ke `/daftar`, rute yang langsung memulai login Google. Sengaja `<a>` biasa: `<Link>` bisa
 * melakukan prefetch dan memulai login sebelum tombolnya ditekan.
 */
export function SignupLink({
  from,
  ...props
}: Omit<React.ComponentProps<"a">, "href"> & { from: string }) {
  return <a href={`/daftar?dari=${from}`} {...props} />;
}
