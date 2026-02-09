"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { WalletButton } from "@/components/wallet-button"
import { Zap, Menu, X } from "lucide-react"
import Link from "next/link"

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Zap className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight">SolLaunch</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Home
          </Link>
          <Link href="/create" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Create Token
          </Link>
          <Link href="/tokens" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            My Tokens
          </Link>
          <Link href="/docs" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Docs
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <WalletButton />
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav className="flex flex-col gap-4 border-t border-border/50 bg-background p-4 md:hidden">
          <Link href="/" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Home
          </Link>
          <Link href="/create" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Create Token
          </Link>
          <Link href="/tokens" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            My Tokens
          </Link>
          <Link href="/docs" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Docs
          </Link>
        </nav>
      )}
    </header>
  )
}
