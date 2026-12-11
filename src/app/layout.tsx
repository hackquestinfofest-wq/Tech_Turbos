import "./globals.css";

// The <html> element is rendered by app/[locale]/layout.tsx so that each
// language gets the right lang attribute. This root layout only passes through.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
