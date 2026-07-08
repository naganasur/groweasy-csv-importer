import "./globals.css";

export const metadata = {
  title: "GrowEasy CSV Importer",
  description: "AI-powered CRM lead importer for any CSV format",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-body min-h-screen bg-canvas text-ink">{children}</body>
    </html>
  );
}
