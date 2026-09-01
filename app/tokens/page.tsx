"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useWallet, type Token } from "@/components/wallet-provider"
import {
  getExplorerUrl,
  mintMoreTokens,
  freezeTokenAccount,
  thawTokenAccount,
  updateTokenMetadata,
  revokeAuthority,
} from "@/lib/solana"
import {
  Coins,
  ExternalLink,
  Copy,
  Plus,
  Wallet,
  Sparkles,
  MoreVertical,
  CirclePlus,
  Snowflake,
  Sun,
  Pencil,
  ShieldOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import Link from "next/link"
import { PublicKey } from "@solana/web3.js"

type ActionType = "mint" | "freeze" | "thaw" | "update" | "revoke-mint" | "revoke-freeze" | null

export default function TokensPage() {
  const { connected, createdTokens, network, publicKey, signTransaction, updateToken } = useWallet()
  const [selectedToken, setSelectedToken] = useState<Token | null>(null)
  const [actionType, setActionType] = useState<ActionType>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [actionResult, setActionResult] = useState<{ success: boolean; message: string } | null>(null)

  // Form states
  const [mintAmount, setMintAmount] = useState("")
  const [freezeAddress, setFreezeAddress] = useState("")
  const [updateField, setUpdateField] = useState("name")
  const [updateValue, setUpdateValue] = useState("")

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const openAction = (token: Token, action: ActionType) => {
    setSelectedToken(token)
    setActionType(action)
    setActionResult(null)
    setMintAmount("")
    setFreezeAddress(publicKey || "")
    setUpdateField("name")
    setUpdateValue("")
  }

  const closeDialog = () => {
    setSelectedToken(null)
    setActionType(null)
    setActionResult(null)
  }

  const handleMint = async () => {
    if (!selectedToken || !publicKey || !signTransaction || !mintAmount) return

    setIsProcessing(true)
    try {
      const result = await mintMoreTokens({
        mintAddress: selectedToken.mintAddress,
        amount: mintAmount,
        decimals: selectedToken.decimals,
        walletPublicKey: new PublicKey(publicKey),
        signTransaction,
      })

      if (result.success) {
        // token.supply is stored as the human-readable amount (before decimal scaling)
        // mintAmount is also human-readable, so we can add them directly
        const newSupply = (BigInt(selectedToken.supply) + BigInt(mintAmount)).toString()
        updateToken(selectedToken.id, { supply: newSupply })
        // Keep selectedToken in sync for accurate display in the dialog
        setSelectedToken((prev) => prev ? { ...prev, supply: newSupply } : prev)
        setActionResult({
          success: true,
          message: `Successfully minted ${Number(mintAmount).toLocaleString()} ${selectedToken.symbol} tokens!`,
        })
      } else {
        setActionResult({ success: false, message: result.error || "Failed to mint tokens" })
      }
    } catch (error: any) {
      setActionResult({ success: false, message: error?.message || "Failed to mint tokens" })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleFreeze = async () => {
    if (!selectedToken || !publicKey || !signTransaction || !freezeAddress) return

    setIsProcessing(true)
    try {
      const result = await freezeTokenAccount({
        mintAddress: selectedToken.mintAddress,
        targetWallet: freezeAddress,
        walletPublicKey: new PublicKey(publicKey),
        signTransaction,
      })

      if (result.success) {
        setActionResult({
          success: true,
          message: `Successfully froze token account for ${freezeAddress.slice(0, 8)}...`,
        })
      } else {
        setActionResult({ success: false, message: result.error || "Failed to freeze account" })
      }
    } catch (error: any) {
      setActionResult({ success: false, message: error?.message || "Failed to freeze account" })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleThaw = async () => {
    if (!selectedToken || !publicKey || !signTransaction || !freezeAddress) return

    setIsProcessing(true)
    try {
      const result = await thawTokenAccount({
        mintAddress: selectedToken.mintAddress,
        targetWallet: freezeAddress,
        walletPublicKey: new PublicKey(publicKey),
        signTransaction,
      })

      if (result.success) {
        setActionResult({
          success: true,
          message: `Successfully thawed token account for ${freezeAddress.slice(0, 8)}...`,
        })
      } else {
        setActionResult({ success: false, message: result.error || "Failed to thaw account" })
      }
    } catch (error: any) {
      setActionResult({ success: false, message: error?.message || "Failed to thaw account" })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleUpdateMetadata = async () => {
    if (!selectedToken || !publicKey || !signTransaction || !updateValue) return

    setIsProcessing(true)
    try {
      const result = await updateTokenMetadata({
        mintAddress: selectedToken.mintAddress,
        field: updateField,
        value: updateValue,
        walletPublicKey: new PublicKey(publicKey),
        signTransaction,
      })

      if (result.success) {
        // Update local state
        if (updateField === "name") {
          updateToken(selectedToken.id, { name: updateValue })
        } else if (updateField === "symbol") {
          updateToken(selectedToken.id, { symbol: updateValue })
        } else if (updateField === "description") {
          updateToken(selectedToken.id, { description: updateValue })
        }
        setActionResult({ success: true, message: `Successfully updated ${updateField}!` })
      } else {
        setActionResult({ success: false, message: result.error || "Failed to update metadata" })
      }
    } catch (error: any) {
      setActionResult({ success: false, message: error?.message || "Failed to update metadata" })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRevokeAuthority = async (type: "mint" | "freeze") => {
    if (!selectedToken || !publicKey || !signTransaction) return

    setIsProcessing(true)
    try {
      const result = await revokeAuthority({
        mintAddress: selectedToken.mintAddress,
        authorityType: type,
        walletPublicKey: new PublicKey(publicKey),
        signTransaction,
      })

      if (result.success) {
        // Update local state
        if (type === "mint") {
          updateToken(selectedToken.id, { hasMint: false })
          setSelectedToken((prev) => prev ? { ...prev, hasMint: false } : prev)
        } else {
          updateToken(selectedToken.id, { hasFreeze: false })
          setSelectedToken((prev) => prev ? { ...prev, hasFreeze: false } : prev)
        }
        setActionResult({
          success: true,
          message: `Successfully revoked ${type} authority! This action is irreversible.`,
        })
      } else {
        setActionResult({ success: false, message: result.error || `Failed to revoke ${type} authority` })
      }
    } catch (error: any) {
      setActionResult({ success: false, message: error?.message || `Failed to revoke ${type} authority` })
    } finally {
      setIsProcessing(false)
    }
  }

  if (!connected) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
              <Wallet className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold">Connect Your Wallet</h2>
            <p className="mt-2 text-muted-foreground">Connect a wallet to view your tokens</p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">My Tokens</h1>
              <p className="mt-2 text-muted-foreground">
                {createdTokens.length > 0
                  ? `You have created ${createdTokens.length} token${createdTokens.length !== 1 ? "s" : ""} on ${network}`
                  : "Manage your created SPL tokens"}
              </p>
            </div>
            <Button asChild>
              <Link href="/create">
                <Plus className="mr-2 h-4 w-4" />
                Create Token
              </Link>
            </Button>
          </div>

          <div className="mb-6 flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3 w-fit">
            <div className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
            <span className="text-sm font-medium text-cyan-400">
              Token-2022 Program on Solana {network.charAt(0).toUpperCase() + network.slice(1)}
            </span>
          </div>

          {createdTokens.length === 0 ? (
            <Card className="border-dashed border-border/50 bg-card/30">
              <CardContent className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                  <Sparkles className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold">No tokens yet</h3>
                <p className="mt-2 text-center text-muted-foreground">
                  Create your first SPL token on {network} to get started
                </p>
                <Button className="mt-6" asChild>
                  <Link href="/create">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Token
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {createdTokens.map((token) => (
                <Card key={token.id} className="border-border/50 bg-card/50 transition-colors hover:border-primary/30">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary overflow-hidden">
                        {token.image ? (
                          <img
                            src={token.image || "/placeholder.svg"}
                            alt={token.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Coins className="h-6 w-6 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{token.name}</h3>
                        <p className="font-mono text-sm text-primary">${token.symbol}</p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {token.hasMint && (
                            <DropdownMenuItem onClick={() => openAction(token, "mint")}>
                              <CirclePlus className="mr-2 h-4 w-4" />
                              Mint More Tokens
                            </DropdownMenuItem>
                          )}
                          {token.hasFreeze && (
                            <>
                              <DropdownMenuItem onClick={() => openAction(token, "freeze")}>
                                <Snowflake className="mr-2 h-4 w-4" />
                                Freeze Account
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openAction(token, "thaw")}>
                                <Sun className="mr-2 h-4 w-4" />
                                Thaw Account
                              </DropdownMenuItem>
                            </>
                          )}
                          {token.isMutable && (
                            <DropdownMenuItem onClick={() => openAction(token, "update")}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Update Metadata
                            </DropdownMenuItem>
                          )}
                          {(token.hasMint || token.hasFreeze) && (
                            <>
                              <DropdownMenuSeparator />
                              {token.hasMint && (
                                <DropdownMenuItem
                                  onClick={() => openAction(token, "revoke-mint")}
                                  className="text-red-400 focus:text-red-400"
                                >
                                  <ShieldOff className="mr-2 h-4 w-4" />
                                  Revoke Mint Authority
                                </DropdownMenuItem>
                              )}
                              {token.hasFreeze && (
                                <DropdownMenuItem
                                  onClick={() => openAction(token, "revoke-freeze")}
                                  className="text-red-400 focus:text-red-400"
                                >
                                  <ShieldOff className="mr-2 h-4 w-4" />
                                  Revoke Freeze Authority
                                </DropdownMenuItem>
                              )}
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {token.description && (
                      <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{token.description}</p>
                    )}

                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Supply</span>
                        <span className="font-mono">{Number(token.supply).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Decimals</span>
                        <span className="font-mono">{token.decimals}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Created</span>
                        <span>{token.createdAt}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {token.isMutable && (
                        <Badge variant="secondary" className="text-xs">
                          Mutable
                        </Badge>
                      )}
                      {token.hasMint && (
                        <Badge variant="outline" className="text-xs text-green-400 border-green-400/30">
                          Mint Authority
                        </Badge>
                      )}
                      {token.hasFreeze && (
                        <Badge variant="outline" className="text-xs text-blue-400 border-blue-400/30">
                          Freeze Authority
                        </Badge>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-border/50 bg-input p-2">
                      <span className="flex-1 truncate font-mono text-xs text-muted-foreground">
                        {token.mintAddress}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0"
                        onClick={() => copyToClipboard(token.mintAddress)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" asChild>
                        <a href={getExplorerUrl(token.mintAddress, "token")} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </div>

                    {token.signature && (
                      <div className="mt-2">
                        <a
                          href={getExplorerUrl(token.signature, "tx")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                        >
                          View Transaction <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Mint More Tokens Dialog */}
      <Dialog open={actionType === "mint"} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mint More Tokens</DialogTitle>
            <DialogDescription>Mint additional {selectedToken?.symbol} tokens to your wallet.</DialogDescription>
          </DialogHeader>
          {actionResult ? (
            <div
              className={`flex items-start gap-3 p-4 rounded-lg ${actionResult.success ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"}`}
            >
              {actionResult.success ? (
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              )}
              <p className={actionResult.success ? "text-green-400" : "text-red-400"}>{actionResult.message}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="mintAmount">Amount to Mint</Label>
                <Input
                  id="mintAmount"
                  type="number"
                  placeholder="e.g., 1000000"
                  value={mintAmount}
                  onChange={(e) => setMintAmount(e.target.value)}
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Current supply: {Number(selectedToken?.supply || 0).toLocaleString()}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            {actionResult ? (
              <Button onClick={closeDialog}>Close</Button>
            ) : (
              <>
                <Button variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button onClick={handleMint} disabled={isProcessing || !mintAmount}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Minting...
                    </>
                  ) : (
                    "Mint Tokens"
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Freeze Account Dialog */}
      <Dialog open={actionType === "freeze"} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Freeze Token Account</DialogTitle>
            <DialogDescription>Freeze a wallet's ability to transfer {selectedToken?.symbol} tokens.</DialogDescription>
          </DialogHeader>
          {actionResult ? (
            <div
              className={`flex items-start gap-3 p-4 rounded-lg ${actionResult.success ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"}`}
            >
              {actionResult.success ? (
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              )}
              <p className={actionResult.success ? "text-green-400" : "text-red-400"}>{actionResult.message}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="freezeAddress">Wallet Address to Freeze</Label>
                <Input
                  id="freezeAddress"
                  placeholder="Enter wallet address"
                  value={freezeAddress}
                  onChange={(e) => setFreezeAddress(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            {actionResult ? (
              <Button onClick={closeDialog}>Close</Button>
            ) : (
              <>
                <Button variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button onClick={handleFreeze} disabled={isProcessing || !freezeAddress}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Freezing...
                    </>
                  ) : (
                    "Freeze Account"
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Thaw Account Dialog */}
      <Dialog open={actionType === "thaw"} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thaw Token Account</DialogTitle>
            <DialogDescription>
              Unfreeze a wallet's ability to transfer {selectedToken?.symbol} tokens.
            </DialogDescription>
          </DialogHeader>
          {actionResult ? (
            <div
              className={`flex items-start gap-3 p-4 rounded-lg ${actionResult.success ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"}`}
            >
              {actionResult.success ? (
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              )}
              <p className={actionResult.success ? "text-green-400" : "text-red-400"}>{actionResult.message}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="thawAddress">Wallet Address to Thaw</Label>
                <Input
                  id="thawAddress"
                  placeholder="Enter wallet address"
                  value={freezeAddress}
                  onChange={(e) => setFreezeAddress(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            {actionResult ? (
              <Button onClick={closeDialog}>Close</Button>
            ) : (
              <>
                <Button variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button onClick={handleThaw} disabled={isProcessing || !freezeAddress}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Thawing...
                    </>
                  ) : (
                    "Thaw Account"
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Metadata Dialog */}
      <Dialog open={actionType === "update"} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Token Metadata</DialogTitle>
            <DialogDescription>Update the metadata for {selectedToken?.name}.</DialogDescription>
          </DialogHeader>
          {actionResult ? (
            <div
              className={`flex items-start gap-3 p-4 rounded-lg ${actionResult.success ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"}`}
            >
              {actionResult.success ? (
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              )}
              <p className={actionResult.success ? "text-green-400" : "text-red-400"}>{actionResult.message}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="updateField">Field to Update</Label>
                <select
                  id="updateField"
                  value={updateField}
                  onChange={(e) => setUpdateField(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="name">Name</option>
                  <option value="symbol">Symbol</option>
                  <option value="uri">Image URI</option>
                  <option value="description">Description</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="updateValue">New Value</Label>
                <Input
                  id="updateValue"
                  placeholder={`Enter new ${updateField}`}
                  value={updateValue}
                  onChange={(e) => setUpdateValue(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            {actionResult ? (
              <Button onClick={closeDialog}>Close</Button>
            ) : (
              <>
                <Button variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateMetadata} disabled={isProcessing || !updateValue}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update Metadata"
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Mint Authority Dialog */}
      <Dialog open={actionType === "revoke-mint"} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Mint Authority</DialogTitle>
            <DialogDescription className="text-red-400">
              Warning: This action is irreversible! You will permanently lose the ability to mint more{" "}
              {selectedToken?.symbol} tokens.
            </DialogDescription>
          </DialogHeader>
          {actionResult ? (
            <div
              className={`flex items-start gap-3 p-4 rounded-lg ${actionResult.success ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"}`}
            >
              {actionResult.success ? (
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              )}
              <p className={actionResult.success ? "text-green-400" : "text-red-400"}>{actionResult.message}</p>
            </div>
          ) : (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
              <p className="text-sm text-red-300">
                Are you sure you want to revoke the mint authority? This will make the total supply fixed forever at{" "}
                {Number(selectedToken?.supply || 0).toLocaleString()} tokens.
              </p>
            </div>
          )}
          <DialogFooter>
            {actionResult ? (
              <Button onClick={closeDialog}>Close</Button>
            ) : (
              <>
                <Button variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => handleRevokeAuthority("mint")} disabled={isProcessing}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Revoking...
                    </>
                  ) : (
                    "Revoke Mint Authority"
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Freeze Authority Dialog */}
      <Dialog open={actionType === "revoke-freeze"} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Freeze Authority</DialogTitle>
            <DialogDescription className="text-red-400">
              Warning: This action is irreversible! You will permanently lose the ability to freeze/thaw{" "}
              {selectedToken?.symbol} token accounts.
            </DialogDescription>
          </DialogHeader>
          {actionResult ? (
            <div
              className={`flex items-start gap-3 p-4 rounded-lg ${actionResult.success ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"}`}
            >
              {actionResult.success ? (
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              )}
              <p className={actionResult.success ? "text-green-400" : "text-red-400"}>{actionResult.message}</p>
            </div>
          ) : (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
              <p className="text-sm text-red-300">
                Are you sure you want to revoke the freeze authority? This will permanently remove your ability to
                freeze or thaw any token accounts.
              </p>
            </div>
          )}
          <DialogFooter>
            {actionResult ? (
              <Button onClick={closeDialog}>Close</Button>
            ) : (
              <>
                <Button variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => handleRevokeAuthority("freeze")} disabled={isProcessing}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Revoking...
                    </>
                  ) : (
                    "Revoke Freeze Authority"
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
