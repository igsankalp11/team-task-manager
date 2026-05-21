import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tasklight — Team Task Manager",
  description: "Projects, tasks, and teams. The quiet way.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen relative">
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
