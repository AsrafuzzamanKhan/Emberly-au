const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

/** All prices are stored in cents, GST inclusive (plan 10.1). */
export const formatCents = (cents: number) => aud.format(cents / 100);
/** "$99" instead of "$99.00" for round marketing amounts. */
export const formatShort = (cents: number) => (cents % 100 === 0 ? aud.format(cents / 100).replace(/\.00$/, "") : aud.format(cents / 100));

/** GST component of a GST-inclusive amount (1/11th). */
export const gstOf = (cents: number) => Math.round(cents / 11);

export const priceRange = (cents: number[]) => {
  const min = Math.min(...cents);
  const max = Math.max(...cents);
  return min === max ? formatCents(min) : `${formatCents(min)} – ${formatCents(max)}`;
};
