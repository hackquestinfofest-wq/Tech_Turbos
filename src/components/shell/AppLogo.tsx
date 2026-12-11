/* eslint-disable @next/next/no-img-element -- static export, images are unoptimized */

/** The SaarthiLink logo (public/logo.png, made from the uploaded artwork). Decorative next to the name. */
export function AppLogo({ className }: { className?: string }) {
  return <img src="/logo.png" alt="" aria-hidden width={256} height={256} className={`object-contain ${className ?? ""}`} />;
}

/** "Saarthi" in ink plus "Link" in brand blue, like the Imperium Networks wordmark. */
export function Wordmark({ name, className }: { name: string; className?: string }) {
  const split = name.match(/^(.*?)(Link)$/);
  return (
    <span className={`font-display font-bold tracking-tight text-ink ${className ?? ""}`}>
      {split ? (
        <>
          {split[1]}
          <span className="text-brand">{split[2]}</span>
        </>
      ) : (
        name
      )}
    </span>
  );
}
