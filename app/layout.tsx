import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Humanizer",
  description: "Local-only humanizing rewrite tool",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#0f0f0f" }}>{children}</body>
    </html>
  );
}
