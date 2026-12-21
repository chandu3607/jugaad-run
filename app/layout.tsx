import "./globals.css";
export const metadata = {
  title: "Kids’ City Dash",
  description:
    "Race through Delhi, Jaipur, Mumbai and Hyderabad with Devansh, Jai, Hitesh and Veekshita.",
  icons: { icon: "/coin.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
