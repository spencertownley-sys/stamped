import type { Metadata } from "next";
import Prose from "@/components/Prose";

export const metadata: Metadata = { title: "Privacy", description: "What Stamped stores, where, and what it never collects." };

export default function Page() {
  return (
    <Prose title="Privacy" updated="1 December 2026">
      <p>This is a plain-language draft. Have it reviewed before relying on it for legal compliance.</p>
      <h2>Without an account</h2>
      <p>Your map, notes, ratings, trips and settings are saved only in your browser&apos;s local storage on this device. We don&apos;t receive them. Clearing your browser data deletes them, so export a backup from Settings if you want to keep one.</p>
      <h2>Share links</h2>
      <p>A share link contains your name (if you set one), your home country and your lists of visited, lived and want-to-go places, compressed into the part of the link after the # sign. That part is never sent to our server. Anyone you give the link to can see that information. Notes, ratings, years and trips are never included.</p>
      <h2>With an account (optional)</h2>
      <p>If you sign in with your email, we store your email address and a copy of your travel data in our database (Supabase) so you can use it on other devices. If you turn on a public profile, your username, display name and map become visible to anyone with the link; notes stay private. You can delete your synced map and profile at any time with Delete account data in Settings. To have your sign-in record removed as well, contact the site owner through the project&apos;s GitHub repository.</p>
      <h2>Analytics</h2>
      <p>We count anonymous page views and a few events, such as &ldquo;a place was marked visited&rdquo; or &ldquo;a share image was downloaded&rdquo;, using PostHog (US cloud). It runs without cookies or local storage, without personal profiles, without session recording or click tracking, and IP addresses are discarded. If your browser sends Do Not Track, nothing is sent. Events never include which countries you&apos;ve visited, your notes or your name.</p>
      <h2>Hosting</h2>
      <p>The site is hosted on Vercel, which processes standard request logs (such as IP address and browser type) to serve pages and protect against abuse.</p>
    </Prose>
  );
}
