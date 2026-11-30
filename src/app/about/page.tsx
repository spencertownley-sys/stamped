import type { Metadata } from "next";
import Prose from "@/components/Prose";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = { title: "About", description: "What Stamped is, how it counts countries, and where its data comes from." };

export default function Page() {
  return (
    <Prose title="About Stamped">
      <p>Stamped is a free way to count the countries you&apos;ve been to. Tap a map, tick a list, swipe through cards or spin a globe. Your map saves on your device straight away, with no sign-up.</p>
      <h2>How we count</h2>
      <p>The headline number is out of 195: the 193 United Nations member states plus the two UN observer states, Vatican City and Palestine. Territories such as Greenland, Puerto Rico, Hong Kong, Taiwan and Kosovo are counted separately, so you can track them without arguing about them. You can also switch on the 50 US states plus Washington, D.C., and Canada&apos;s 13 provinces and territories.</p>
      <p>Visited and Lived there both count towards your total. Want to go builds your bucket list.</p>
      <h2>Where the data comes from</h2>
      <ul>
        <li>Country outlines: Natural Earth (public domain), via the world-atlas package.</li>
        <li>States and provinces: Natural Earth admin-1 boundaries.</li>
        <li>Country names, capitals, areas and borders: the world-countries dataset by Mohammed Le Doze, under the Open Database License (ODbL 1.0). Stamped&apos;s place list is a derived database under the same licence.</li>
        <li>Rarity, best months, signature dishes and facts: compiled for Stamped as general guidance. Rarity bands are based on approximate yearly international arrivals before 2020.</li>
      </ul>
      <p>Map boundaries are simplified for speed and are not a statement on any border or dispute.</p>
      <h2>Open source</h2>
      <p>
        Stamped is open source under the MIT licence. Read the code, report a problem or suggest a feature on <a href={REPO_URL}>GitHub</a>.
      </p>
    </Prose>
  );
}
