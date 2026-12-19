import "./globals.css";
export const metadata = { title: "Notes", description: "Simple Postgres notes app" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
