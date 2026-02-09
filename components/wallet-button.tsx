"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useWallet } from "@/components/wallet-provider"
import { getExplorerUrl } from "@/lib/solana"
import { requestAirdrop } from "@/lib/solana"
import { Wallet, ChevronDown, Copy, LogOut, ExternalLink, Check, AlertCircle, Droplets, Loader2 } from "lucide-react"

export function WalletButton() {
  const {
    connected,
    connecting,
    publicKey,
    walletName,
    balance,
    connect,
    disconnect,
    availableWallets,
    network,
    refreshBalance,
  } = useWallet()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [isAirdropping, setIsAirdropping] = useState(false)

  const handleCopyAddress = () => {
    if (publicKey) {
      navigator.clipboard.writeText(publicKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleConnect = async (walletType: "phantom" | "solflare" | "backpack") => {
    setConnectionError(null)
    try {
      await connect(walletType)
      setDialogOpen(false)
    } catch (error: any) {
      setConnectionError(error?.message || "Failed to connect wallet")
    }
  }

  const handleAirdrop = async () => {
    if (!publicKey) return
    setIsAirdropping(true)
    try {
      await requestAirdrop(publicKey, 1)
      await refreshBalance()
    } catch (error) {
      console.error("[v0] Airdrop failed:", error)
    } finally {
      setIsAirdropping(false)
    }
  }

  if (connected) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-2 border-primary/30 bg-primary/10 hover:bg-primary/20">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
              {walletName?.[0]}
            </div>
            <span className="hidden sm:inline">
              {publicKey?.slice(0, 4)}...{publicKey?.slice(-4)}
            </span>
            <span className="text-primary">{balance.toFixed(2)} SOL</span>
            <span className="text-xs text-cyan-400">({network})</span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="px-2 py-2">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Connected with {walletName}</p>
              <span className="text-xs px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400">{network}</span>
            </div>
            <p className="font-mono text-sm break-all mt-1">{publicKey}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleCopyAddress}>
            {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
            {copied ? "Copied!" : "Copy Address"}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href={getExplorerUrl(publicKey!, "address")} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" />
              View on Solscan
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleAirdrop} disabled={isAirdropping}>
            {isAirdropping ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Droplets className="mr-2 h-4 w-4" />}
            {isAirdropping ? "Requesting..." : "Request 1 SOL Airdrop"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={disconnect} className="text-destructive focus:text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <>
      <Button onClick={() => setDialogOpen(true)} disabled={connecting} className="gap-2">
        <Wallet className="h-4 w-4" />
        {connecting ? "Connecting..." : "Connect Wallet"}
      </Button>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setConnectionError(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Connect Wallet</DialogTitle>
            <DialogDescription>Connect to SolLaunch on Solana Devnet</DialogDescription>
          </DialogHeader>

          {connectionError && (
            <div className="flex items-start gap-2 rounded-md bg-red-500/10 border border-red-500/30 p-3 text-sm text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Connection Failed</p>
                <p className="text-xs mt-1 text-red-300/80">{connectionError}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 py-4">
            {availableWallets.map((wallet) => (
              <Button
                key={wallet.name}
                variant="outline"
                className="justify-between h-14 bg-transparent"
                onClick={() => handleConnect(wallet.name.toLowerCase() as "phantom" | "solflare" | "backpack")}
                disabled={connecting}
              >
                <div className="flex items-center gap-3">
                  <WalletIcon name={wallet.name} />
                  <span>{wallet.name}</span>
                </div>
                {wallet.installed ? (
                  <span className="text-xs text-primary">Detected</span>
                ) : (
                  <span className="text-xs text-muted-foreground">Not Installed</span>
                )}
              </Button>
            ))}
          </div>

          <div className="rounded-md bg-cyan-500/10 border border-cyan-500/30 p-3 text-xs">
            <p className="font-medium text-cyan-400">Devnet Mode</p>
            <p className="text-muted-foreground mt-1">
              Tokens are deployed to Solana Devnet. Make sure your wallet is set to Devnet network. You can request free
              SOL for testing after connecting.
            </p>
          </div>

          <p className="text-center text-xs text-muted-foreground">By connecting, you agree to our Terms of Service</p>
        </DialogContent>
      </Dialog>
    </>
  )
}

function WalletIcon({ name }: { name: string }) {
  switch (name.toLowerCase()) {
    case "phantom":
      return (
        <svg width="24" height="24" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="128" height="128" rx="26" fill="#AB9FF2" />
          <path
            d="M110.5 64.5C110.5 87.696 91.696 106.5 68.5 106.5H38.5C32.701 106.5 28 101.799 28 96V32C28 26.201 32.701 21.5 38.5 21.5H68.5C91.696 21.5 110.5 40.304 110.5 63.5V64.5Z"
            fill="url(#paint0_linear)"
          />
          <path
            d="M48 62C51.3137 62 54 59.3137 54 56C54 52.6863 51.3137 50 48 50C44.6863 50 42 52.6863 42 56C42 59.3137 44.6863 62 48 62Z"
            fill="white"
          />
          <path
            d="M68 62C71.3137 62 74 59.3137 74 56C74 52.6863 71.3137 50 68 50C64.6863 50 62 52.6863 62 56C62 59.3137 64.6863 62 68 62Z"
            fill="white"
          />
          <defs>
            <linearGradient
              id="paint0_linear"
              x1="69.25"
              y1="21.5"
              x2="69.25"
              y2="106.5"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#534BB1" />
              <stop offset="1" stopColor="#551BF9" />
            </linearGradient>
          </defs>
        </svg>
      )
    case "solflare":
      return (
        <svg width="24" height="24" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="128" height="128" rx="26" fill="#FC7227" />
          <path d="M64 24L88 48L64 72L40 48L64 24Z" fill="white" />
          <path d="M64 56L88 80L64 104L40 80L64 56Z" fill="white" fillOpacity="0.6" />
        </svg>
      )
    case "backpack":
      return (
        <svg width="24" height="24" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="128" height="128" rx="26" fill="#E33E3F" />
          <rect x="36" y="44" width="56" height="60" rx="8" fill="white" />
          <rect x="48" y="28" width="32" height="24" rx="4" fill="white" />
          <rect x="48" y="68" width="32" height="12" rx="2" fill="#E33E3F" />
        </svg>
      )
    default:
      return <Wallet className="h-6 w-6" />
  }
}
