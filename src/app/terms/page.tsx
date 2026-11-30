import type { Metadata } from "next";
import Prose from "@/components/Prose";

export const metadata: Metadata = { title: "Terms", description: "The terms for using Stamped." };

export default function Page() {
  return (
    <Prose title="Terms of use" updated="30 November 2026">
      <p>This is a plain-language draft. Have it reviewed before relying on it.</p>
      <h2>The service</h2>
      <p>Stamped is a free tool for keeping a personal record of places you&apos;ve visited. It is provided as is, without warranties. Features may change.</p>
      <h2>Your content</h2>
      <p>You own what you enter. If you make a public profile or share a link, you&apos;re choosing to show that information to others. Don&apos;t put anything in a public username or display name that is offensive or impersonates someone else.</p>
      <h2>Information on the site</h2>
      <p>Facts, best months to visit, rarity bands and dishes are general guidance, not travel advice. Check official sources for entry rules, safety and visas before you travel. Maps are simplified and are not a statement on any border or territorial dispute.</p>
      <h2>Open source</h2>
      <p>The code is available under the MIT licence. These terms cover the hosted website.</p>
    </Prose>
  );
}
