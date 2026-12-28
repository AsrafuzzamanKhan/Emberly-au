// One place to change the brand and store rules (plan 16.1 "still to decide").
export const store = {
  name: "Emberly",
  shortName: "Emberly",
  tagline: "Everyday clothing and festive wear, shipped across Australia",
  email: "hello@example.com",
  abn: "00 000 000 000", // replace with your ABN
  location: "Adelaide, South Australia",
  freeShippingThresholdCents: 9900,
  changeOfMindReturnDays: 30,
  stockReservationMinutes: 30,
  showDeliveryOptions: false, // true = shoppers choose Parcel Post, Express or Parcel Locker; false = always Parcel Post
  gstRegistered: false, // turn on once registered (GST turnover $75k)
};

export const navLinks = [
  { label: "Women", href: "/shop?dept=women" },
  { label: "Men", href: "/shop?dept=men" },
  { label: "Kids", href: "/shop?dept=kids" },
  { label: "Ethnic wear", href: "/shop?group=Ethnic%20wear" },
  { label: "Activewear", href: "/shop?category=activewear" },
  { label: "Beauty", href: "/shop?category=beauty" },
  { label: "Sunglasses", href: "/shop?category=sunglasses" },
  { label: "Festive edit", href: "/shop?festive=1" },
  { label: "Sale", href: "/shop?sale=1" },
];

/** Internal address of the ASP.NET Core API (server side only). Required: the site has no data without it. */
export function apiUrl(): string {
  const url = process.env.API_URL;
  if (!url) throw new Error("API_URL is not set. Point it at the ASP.NET Core API, e.g. http://localhost:8080.");
  return url;
}
