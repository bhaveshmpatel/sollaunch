import type React from "react"
import type { Metadata } from "next"
import "./globals.css"
import { WalletProvider } from "@/components/wallet-provider"

export const metadata: Metadata = {
  title: "SolLaunch - Solana Token Launchpad",
  description: "Create and deploy custom SPL tokens on Solana",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased">
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  )
}
