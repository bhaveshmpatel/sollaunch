"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { useWallet } from "@/components/wallet-provider"
import { TokenPreview } from "@/components/token-preview"
import { createToken, getExplorerUrl, requestAirdrop } from "@/lib/solana"
import { PublicKey } from "@solana/web3.js"
import { Upload, Loader2, AlertCircle, CheckCircle2, ExternalLink, Copy, RefreshCw, Droplets } from "lucide-react"
import Link from "next/link"

export interface TokenConfig {
  name: string
  symbol: string
  description: string
  image: string | null
  decimals: number
  totalSupply: string
  isMutable: boolean
  hasFreeze: boolean
  hasMint: boolean
}

export function TokenForm() {
  const { connected, publicKey, balance, addToken, signTransaction, refreshBalance, network } = useWallet()
  const [isDeploying, setIsDeploying] = useState(false)
  const [isAirdropping, setIsAirdropping] = useState(false)
  const [deployStatus, setDeployStatus] = useState<"idle" | "success" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [deployedToken, setDeployedToken] = useState<{
    mintAddress: string
    tokenAccount: string
    signature: string
    name: string
    symbol: string
  } | null>(null)
  const [tokenConfig, setTokenConfig] = useState<TokenConfig>({
    name: "",
    symbol: "",
    description: "",
    image: null,
    decimals: 9,
    totalSupply: "1000000000",
    isMutable: true,
    hasFreeze: false,
    hasMint: true,
  })

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setTokenConfig((prev) => ({ ...prev, image: reader.result as string }))
      }
      reader.readAsDataURL(file)
    }
  }, [])

  const handleDeploy = async () => {
    if (!connected || !publicKey || !signTransaction) return

    setIsDeploying(true)
    setDeployStatus("idle")
    setDeployedToken(null)
    setErrorMessage(null)

    try {
      const result = await createToken({
        name: tokenConfig.name,
        symbol: tokenConfig.symbol,
        description: tokenConfig.description,
        image: tokenConfig.image,
        decimals: tokenConfig.decimals,
        totalSupply: tokenConfig.totalSupply,
        isMutable: tokenConfig.isMutable,
        hasMint: tokenConfig.hasMint,
        hasFreeze: tokenConfig.hasFreeze,
        walletPublicKey: new PublicKey(publicKey),
        signTransaction,
      })

      if (result.success && result.mintAddress) {
        const createdToken = addToken({
          name: tokenConfig.name,
          symbol: tokenConfig.symbol,
          description: tokenConfig.description,
          image: tokenConfig.image,
          supply: tokenConfig.totalSupply,
          decimals: tokenConfig.decimals,
          mintAddress: result.mintAddress,
          tokenAccount: result.tokenAccount,
          signature: result.signature,
          isMutable: tokenConfig.isMutable,
          hasMint: tokenConfig.hasMint,
          hasFreeze: tokenConfig.hasFreeze,
        })

        setDeployedToken({
          mintAddress: result.mintAddress,
          tokenAccount: result.tokenAccount || "",
          signature: result.signature || "",
          name: createdToken.name,
          symbol: createdToken.symbol,
        })

        setDeployStatus("success")
        await refreshBalance()
      } else {
        setErrorMessage(result.error || "Failed to create token")
        setDeployStatus("error")
      }
    } catch (error: any) {
      console.error("[v0] Deploy error:", error)
      setErrorMessage(error?.message || "Failed to deploy token")
      setDeployStatus("error")
    } finally {
      setIsDeploying(false)
    }
  }

  const handleAirdrop = async () => {
    if (!publicKey) return

    setIsAirdropping(true)
    try {
      const success = await requestAirdrop(publicKey, 1)
      if (success) {
        await refreshBalance()
      }
    } catch (error) {
      console.error("[v0] Airdrop error:", error)
    } finally {
      setIsAirdropping(false)
    }
  }

  const handleCreateAnother = () => {
    setTokenConfig({
      name: "",
      symbol: "",
      description: "",
      image: null,
      decimals: 9,
      totalSupply: "1000000000",
      isMutable: true,
      hasFreeze: false,
      hasMint: true,
    })
    setDeployStatus("idle")
    setDeployedToken(null)
    setErrorMessage(null)
  }

  const formatSupply = (value: string) => {
    const num = Number(value)
    if (num >= 1e12) return (num / 1e12).toFixed(2) + "T"
    if (num >= 1e9) return (num / 1e9).toFixed(2) + "B"
    if (num >= 1e6) return (num / 1e6).toFixed(2) + "M"
    if (num >= 1e3) return (num / 1e3).toFixed(2) + "K"
    return value
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const insufficientBalance = balance < 0.05

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        {/* Network Badge */}
        <div className="flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3">
          <div className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
          <span className="text-sm font-medium text-cyan-400">
            Token-2022 Program on Solana {network.charAt(0).toUpperCase() + network.slice(1)}
          </span>
        </div>

        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle>Token Details</CardTitle>
            <CardDescription>Basic information about your token (stored on-chain with Token-2022)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Token Name</Label>
              <Input
                id="name"
                placeholder="e.g., My Awesome Token"
                value={tokenConfig.name}
                onChange={(e) => setTokenConfig((prev) => ({ ...prev, name: e.target.value }))}
                className="bg-input"
                disabled={deployStatus === "success"}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="symbol">Symbol</Label>
              <Input
                id="symbol"
                placeholder="e.g., MAT"
                maxLength={10}
                value={tokenConfig.symbol}
                onChange={(e) => setTokenConfig((prev) => ({ ...prev, symbol: e.target.value.toUpperCase() }))}
                className="bg-input"
                disabled={deployStatus === "success"}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe your token..."
                rows={3}
                value={tokenConfig.description}
                onChange={(e) => setTokenConfig((prev) => ({ ...prev, description: e.target.value }))}
                className="bg-input resize-none"
                disabled={deployStatus === "success"}
              />
            </div>

            <div className="space-y-2">
              <Label>Token Image (URI)</Label>
              <div className="flex items-center gap-4">
                <label
                  className={`flex h-24 w-24 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-input transition-colors ${deployStatus !== "success" ? "cursor-pointer hover:border-primary/50 hover:bg-input/80" : "cursor-not-allowed opacity-60"}`}
                >
                  {tokenConfig.image ? (
                    <img
                      src={tokenConfig.image || "/placeholder.svg"}
                      alt="Token"
                      className="h-full w-full rounded-xl object-cover"
                    />
                  ) : (
                    <>
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <span className="mt-1 text-xs text-muted-foreground">Upload</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={deployStatus === "success"}
                  />
                </label>
                <div className="text-sm text-muted-foreground">
                  <p>Recommended: 512x512px</p>
                  <p>Max file size: 5MB</p>
                  <p className="text-cyan-400">Stored as on-chain URI</p>
                </div>
              </div>
              {tokenConfig.image && tokenConfig.image.startsWith("data:") && (
                <div className="flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-2 text-xs text-yellow-400">
                  <span className="mt-0.5">⚠️</span>
                  <span>
                    Local images can't be stored on-chain. For persistent token art, upload your image to{" "}
                    <a href="https://www.pinata.cloud/" target="_blank" rel="noopener noreferrer" className="underline">Pinata (IPFS)</a>{" "}
                    or{" "}
                    <a href="https://www.arweave.org/" target="_blank" rel="noopener noreferrer" className="underline">Arweave</a>{" "}
                    and paste the URL here instead.
                  </span>
                </div>
              )}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Or paste a hosted image URL (IPFS, Arweave, HTTPS)</p>
                <Input
                  placeholder="https://... or ipfs://..."
                  value={tokenConfig.image && !tokenConfig.image.startsWith("data:") ? tokenConfig.image : ""}
                  onChange={(e) =>
                    setTokenConfig((prev) => ({ ...prev, image: e.target.value || null }))
                  }
                  className="bg-input text-xs font-mono"
                  disabled={deployStatus === "success"}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle>Token Economics</CardTitle>
            <CardDescription>Configure supply and decimals</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="supply">Total Supply</Label>
                <span className="text-sm font-medium text-primary">{formatSupply(tokenConfig.totalSupply)}</span>
              </div>
              <Input
                id="supply"
                type="number"
                min="1"
                value={tokenConfig.totalSupply}
                onChange={(e) => setTokenConfig((prev) => ({ ...prev, totalSupply: e.target.value }))}
                className="bg-input font-mono"
                disabled={deployStatus === "success"}
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Decimals</Label>
                <span className="font-mono text-sm text-primary">{tokenConfig.decimals}</span>
              </div>
              <Slider
                value={[tokenConfig.decimals]}
                onValueChange={([value]) => setTokenConfig((prev) => ({ ...prev, decimals: value }))}
                min={0}
                max={18}
                step={1}
                className="w-full"
                disabled={deployStatus === "success"}
              />
              <p className="text-xs text-muted-foreground">Standard is 9 decimals for SPL tokens</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle>Token Authority</CardTitle>
            <CardDescription>Control token permissions and mutability</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-border/50 bg-input p-4">
              <div>
                <p className="font-medium">Mutable Metadata</p>
                <p className="text-sm text-muted-foreground">Allow updating token name, symbol, and image</p>
              </div>
              <Switch
                checked={tokenConfig.isMutable}
                onCheckedChange={(checked) => setTokenConfig((prev) => ({ ...prev, isMutable: checked }))}
                disabled={deployStatus === "success"}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/50 bg-input p-4">
              <div>
                <p className="font-medium">Mint Authority</p>
                <p className="text-sm text-muted-foreground">Retain ability to mint more tokens</p>
              </div>
              <Switch
                checked={tokenConfig.hasMint}
                onCheckedChange={(checked) => setTokenConfig((prev) => ({ ...prev, hasMint: checked }))}
                disabled={deployStatus === "success"}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/50 bg-input p-4">
              <div>
                <p className="font-medium">Freeze Authority</p>
                <p className="text-sm text-muted-foreground">Ability to freeze token accounts</p>
              </div>
              <Switch
                checked={tokenConfig.hasFreeze}
                onCheckedChange={(checked) => setTokenConfig((prev) => ({ ...prev, hasFreeze: checked }))}
                disabled={deployStatus === "success"}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <TokenPreview config={tokenConfig} />

        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Deployment Cost</CardTitle>
                <CardDescription>Estimated fees for Token-2022 creation on {network}</CardDescription>
              </div>
              {connected && (
                <Button variant="outline" size="sm" onClick={refreshBalance} className="gap-2 bg-transparent">
                  <RefreshCw className="h-3 w-3" />
                  Refresh
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Your Balance</span>
                <span className={balance < 0.05 ? "text-red-400" : "text-green-400"}>{balance.toFixed(4)} SOL</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Token-2022 Creation</span>
                <span>~0.003 SOL</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Metadata Extension</span>
                <span>~0.002 SOL</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Network Fee</span>
                <span>~0.0001 SOL</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between font-medium">
                <span>Total Estimated</span>
                <span className="text-primary">~0.006 SOL</span>
              </div>
            </div>

            {connected && insufficientBalance && (
              <div className="mt-4 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3">
                <p className="text-sm text-yellow-400 mb-2">Low balance! Get free devnet SOL to deploy your token.</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAirdrop}
                  disabled={isAirdropping}
                  className="w-full gap-2 border-yellow-500/30 hover:bg-yellow-500/20 bg-transparent"
                >
                  {isAirdropping ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Requesting Airdrop...
                    </>
                  ) : (
                    <>
                      <Droplets className="h-4 w-4" />
                      Request 1 SOL Airdrop
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {deployStatus === "error" && errorMessage && (
          <Card className="border-red-500/30 bg-red-500/10">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-400">Deployment Failed</p>
                  <p className="text-sm text-red-300/80 mt-1">{errorMessage}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeployStatus("idle")}
                    className="mt-3 border-red-500/30 hover:bg-red-500/20"
                  >
                    Try Again
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {deployStatus === "success" && deployedToken && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="font-semibold">Token Created Successfully!</h3>
                    <p className="text-sm text-muted-foreground">
                      {deployedToken.name} (${deployedToken.symbol}) is now live on Solana {network} with Token-2022
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Mint Address</p>
                      <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-background p-2">
                        <code className="flex-1 truncate text-xs">{deployedToken.mintAddress}</code>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 shrink-0"
                          onClick={() => copyToClipboard(deployedToken.mintAddress)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" asChild>
                          <a
                            href={getExplorerUrl(deployedToken.mintAddress, "token")}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Transaction</p>
                      <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-background p-2">
                        <code className="flex-1 truncate text-xs">{deployedToken.signature}</code>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 shrink-0"
                          onClick={() => copyToClipboard(deployedToken.signature)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" asChild>
                          <a
                            href={getExplorerUrl(deployedToken.signature, "tx")}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Button asChild className="flex-1">
                      <Link href="/tokens">View My Tokens</Link>
                    </Button>
                    <Button variant="outline" onClick={handleCreateAnother} className="flex-1 bg-transparent">
                      Create Another
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {deployStatus === "idle" && (
          <Button
            className="w-full"
            size="lg"
            onClick={handleDeploy}
            disabled={!connected || !tokenConfig.name || !tokenConfig.symbol || isDeploying || insufficientBalance}
          >
            {isDeploying ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deploying to {network}...
              </>
            ) : !connected ? (
              "Connect Wallet to Deploy"
            ) : insufficientBalance ? (
              "Insufficient SOL Balance"
            ) : (
              "Deploy Token (Token-2022)"
            )}
          </Button>
        )}
      </div>
    </div>
  )
}
