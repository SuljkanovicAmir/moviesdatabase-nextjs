import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { UserProvider } from "@/context/UserContext";
import Header from "@/components/layout/Header";
import BottomNav from "@/components/layout/BottomNav";
import { ToastContainer, Flip } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Cineboxd",
  description: "Track the movies and TV shows you watch",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <UserProvider>
          <Header />
          <ToastContainer transition={Flip} />
          <main>{children}</main>
          <BottomNav />
        </UserProvider>
      </body>
    </html>
  );
}
