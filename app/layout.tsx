import "./globals.css";
export const metadata = {
  title: "Dilli Ki Daud",
  description: "A three-lane chase through the streets of Delhi.",
  icons: { icon: "/coin.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
