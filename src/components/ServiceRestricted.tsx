import Image from "next/image";

const LOGO = "/landing-assets/images/pizza/pizzaimages/main_logo.png";

export function ServiceRestricted() {
  return (
    <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-lg text-center">
        <Image
          src={LOGO}
          alt="SlicePay"
          width={72}
          height={72}
          className="mx-auto mb-8 h-16 w-16 object-contain"
          priority
        />
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-300/90">Attack mode</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          SlicePay is temporarily restricted
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-300">
          We are under attack mode. Services have been restricted until it is safe to use SlicePay again.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Payments, sign-in, and dashboards are unavailable during this restriction. Please try again later.
        </p>
      </div>
    </main>
  );
}
