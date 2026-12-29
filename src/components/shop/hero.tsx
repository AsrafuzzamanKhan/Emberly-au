import Image from "next/image";
import Link from "next/link";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

// Left to right, the photos follow the headline: gym, everyday, wedding.
const LOOKS = [
  { label: "Activewear", href: "/shop?category=activewear", img: "1606903037631-f09fd0bd74b4", alt: "Woman training in mauve leggings and a matching top", position: "object-[50%_40%]" },
  { label: "T-shirts", href: "/shop?category=t-shirts", img: "1521572163474-6864f9cf17ab", alt: "Man in a plain white crew-neck t-shirt", position: "object-center" },
  { label: "Sarees", href: "/shop?category=sarees", img: "1641699862936-be9f49b1c38d", alt: "Woman wearing a purple and gold silk saree", position: "object-[50%_30%]" },
];

/** Gold zari edge, like the woven border of a saree. Decorative. */
function ZariBorder() {
  return (
    <svg aria-hidden="true" className="zari block h-9 w-full text-marigold" fill="none" stroke="currentColor">
      <defs>
        <pattern id="zari" width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M0 3.5h36M0 32.5h36" />
          <path d="M18 8 28 18 18 28 8 18Z" />
          <path d="M18 13.5 22.5 18 18 22.5 13.5 18Z" fill="currentColor" stroke="none" />
          <path d="M0 13.5 4.5 18 0 22.5M36 13.5 31.5 18 36 22.5" />
        </pattern>
      </defs>
      <rect width="100%" height="36" fill="url(#zari)" stroke="none" />
    </svg>
  );
}

export function Hero() {
  return (
    <section className="bg-brand text-white" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-[1400px] gap-x-12 gap-y-9 px-4 pb-6 pt-10 md:pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-center lg:pb-8 lg:pt-8">
        <div>
          <h1 id="hero-title" className="max-w-[13ch] text-[2.75rem] leading-[1] sm:text-[3.75rem] lg:max-w-none lg:text-[2.75rem] xl:text-[3.5rem]">
            From Monday’s gym to Saturday’s wedding
          </h1>
          <p className="mt-5 max-w-[38ch] text-[16px] leading-relaxed text-white/85">
            Everyday clothing, activewear, sarees and panjabi, delivered across Australia all year round.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/shop?new=1" className="press rounded-[3px] bg-white px-6 py-3.5 text-[15px] font-semibold text-ink hover:bg-marigold-soft focus-visible:outline-white">
              Shop new in
            </Link>
            <Link href="/shop?sale=1" className="py-2 text-[15px] underline underline-offset-[6px] hover:text-marigold-soft focus-visible:outline-white">
              Shop sale
            </Link>
          </div>
        </div>

        <ul className="grid grid-cols-3 gap-2 sm:gap-4">
          {LOOKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="group block focus-visible:outline-white">
                {/* sizes is wider than the slot: object-cover scales each photo to the slot height */}
                <div className="relative aspect-[1/2] overflow-hidden bg-brand-deep sm:aspect-[2/3] lg:aspect-auto lg:h-[min(54vh,500px)] lg:min-h-[380px]">
                  <Image src={photo(l.img)} alt={l.alt} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 500px, (min-width: 640px) 45vw, 60vw" className={`object-cover ${l.position}`} />
                </div>
                <span className="mt-3 block text-[15px] group-hover:underline group-hover:underline-offset-4">{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <ZariBorder />
    </section>
  );
}
