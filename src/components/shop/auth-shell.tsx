import Image from "next/image";
import { LockIcon, ReturnIcon, TruckIcon } from "@/components/ui/icons";
import { store } from "@/lib/config";

const HERO = "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80";

/** Split layout for sign in / create account: form on the left, brand photo with reassurance on the right. */
export function AuthShell({ title, sub, children, footer }: { title: string; sub: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-10 lg:grid-cols-[1fr_1fr] lg:items-stretch lg:py-14">
      <div className="mx-auto w-full max-w-md lg:py-6">
        <h1 className="text-[2.4rem] leading-tight md:text-[3rem]">{title}</h1>
        <p className="mb-8 mt-2 text-muted">{sub}</p>
        {children}
        {footer && <div className="mt-8 text-center text-[15px]">{footer}</div>}
      </div>
      <aside className="relative hidden min-h-[560px] overflow-hidden bg-ink lg:block">
        <Image src={HERO} alt="" fill sizes="600px" className="object-cover" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-9 text-white">
          <p className="font-display text-[2rem] leading-tight">Everyday clothing and festive wear, posted from Adelaide.</p>
          <ul className="mt-6 grid gap-3 text-[14px] text-white/85">
            <li className="flex items-center gap-3"><TruckIcon size={18} /> Free delivery over ${store.freeShippingThresholdCents / 100}</li>
            <li className="flex items-center gap-3"><ReturnIcon size={18} /> {store.changeOfMindReturnDays}-day returns</li>
            <li className="flex items-center gap-3"><LockIcon size={18} /> Secure payments by Stripe</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
