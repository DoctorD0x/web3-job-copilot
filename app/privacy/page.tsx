export const metadata = { title: "Privacy Policy · Web3 Job Copilot" };

export default function Privacy() {
  return (
    <article className="mx-auto grid max-w-2xl gap-4 py-8 leading-relaxed">
      <h1>Privacy Policy</h1>
      <p className="text-sm text-ink-mute">Last updated: 15 December 2026</p>
      <p>Web3 Job Copilot helps job seekers build a CV, find jobs, write applications and practise interviews. This page explains what we collect and why.</p>
      <h2 className="text-lg">What we collect</h2>
      <ul className="list-disc pl-5">
        <li>Account data: your email address, and your name and profile picture if you sign in with Google.</li>
        <li>Content you give us: your CV, files you upload, chat messages, job preferences, applications and interview answers.</li>
      </ul>
      <h2 className="text-lg">How we use it</h2>
      <ul className="list-disc pl-5">
        <li>To sign you in and keep your data in your account.</li>
        <li>To generate CVs, cover letters, job scores and interview feedback. Your content is sent to Anthropic&apos;s Claude API for this, and is not used to train models.</li>
      </ul>
      <p>We do not sell your data or use it for advertising. Your portfolio page is public only if you turn that on.</p>
      <h2 className="text-lg">Where it is stored</h2>
      <p>Data is stored with Supabase and the app runs on Vercel. Only you can read your private data.</p>
      <h2 className="text-lg">Your choices</h2>
      <p>You can edit your data in the app at any time, or ask us to delete your account and all its data by emailing the address below.</p>
      <h2 className="text-lg">Contact</h2>
      <p>hoanganhvu141101@gmail.com</p>
    </article>
  );
}
