import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";

import "./globals.css";
import ToasterProvider from "@/components/providers/ToasterProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mansole Hab Training",
  description: "Empowering minds, shaping future",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}
      signInUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL}
      signUpUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL}
      appearance={{
        baseTheme: undefined,
        variables: {
          colorPrimary: "#0F172A",
          colorBackground: "#ffffff",
          colorInputBackground: "#ffffff",
          colorInputText: "#0F172A",
        },
        elements: {
          formButtonPrimary: "bg-slate-900 hover:bg-slate-800 text-sm normal-case",
          card: "shadow-lg",
          headerTitle: "text-slate-900",
          headerSubtitle: "text-slate-600",
        },
      }}
      domain={process.env.CLERK_DOMAIN}
      isSatellite={false}
    >
      <html lang="en">
        <body className={inter.className} suppressHydrationWarning={true}>
          <ToasterProvider />
          
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
