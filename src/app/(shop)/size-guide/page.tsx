import type { Metadata } from "next";
import { Prose } from "@/components/shop/prose";

export const metadata: Metadata = { title: "Size guide" };

const rows = [["XS", "6", "78–82", "60–64", "84–88"], ["S", "8", "83–87", "65–69", "89–93"], ["M", "10–12", "88–94", "70–76", "94–100"], ["L", "14", "95–101", "77–83", "101–107"], ["XL", "16", "102–108", "84–90", "108–114"], ["XXL", "18", "109–116", "91–98", "115–122"]];

export default function Page() {
  return (
    <Prose title="Size guide">
      <p>Measure over light clothing. If you're between sizes, size up for a relaxed fit.</p>
      <h2>Tops, dresses and activewear (cm)</h2>
      <table>
        <thead><tr><th>Size</th><th>AU</th><th>Chest</th><th>Waist</th><th>Hip</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
      <h2>Pants (waist size)</h2>
      <p>Waist sizes 28–38 are your waist measurement in inches. 32 = 81 cm.</p>
      <h2>Kids</h2>
      <p>Kids sizes 2–12 match age in years for an average build.</p>
      <h2>Sarees and tupi</h2>
      <p>Sarees are free size: 5.5 m with an unstitched 0.8 m blouse piece. Tupi: S 54–55 cm, M 56–57 cm, L 58–59 cm head circumference.</p>
    </Prose>
  );
}
