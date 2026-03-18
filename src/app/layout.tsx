import type { Metadata } from "next";
import { DM_Sans, DM_Serif_Display } from "next/font/google";
import { ToastContainer, Flip } from "react-toastify";

import "./globals.css";

import MovieNightFab from "@/components/features/MovieNightFab";
import BottomNav from "@/components/layout/BottomNav";
import Header from "@/components/layout/Header";
import { UserProvider } from "@/context/UserContext";

import "react-toastify/dist/ReactToastify.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

const dmSerifDisplay = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cineboxd",
  description: "Track the movies and TV shows you watch",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${dmSerifDisplay.variable}`} suppressHydrationWarning>
        <UserProvider>
          <Header />
          <ToastContainer transition={Flip} />
          <main>{children}</main>
          <MovieNightFab />
          <BottomNav />
        </UserProvider>
      </body>
    </html>
  );
}
