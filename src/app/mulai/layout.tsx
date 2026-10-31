import { jakartaVariable } from "@/app/fonts-jakarta";

/** Onboarding memakai tampilan dashboard owner, seperti halaman masuk. */
export default function OnboardingLayout({ children }: LayoutProps<"/mulai">) {
  return (
    <div
      data-app="owner"
      className={`${jakartaVariable} bg-frame text-ink flex flex-1 flex-col`}
    >
      {children}
    </div>
  );
}
