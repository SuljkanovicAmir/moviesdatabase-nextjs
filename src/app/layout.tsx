import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "../../../../app/styles/style.css";
import { UserProvider } from "@/context/UserContext";
import Header from "@/components/layout/Header";
import { ToastContainer, Flip } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const montserrat = Montserrat({ weight: "400", subsets: ["latin"] });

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
      <body className={montserrat.className}>
        <UserProvider>
          <Header />
          <ToastContainer transition={Flip} />
          {children}
        </UserProvider>
      </body>
    </html>
  );
}
