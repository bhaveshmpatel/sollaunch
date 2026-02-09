"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { TokenConfig } from "@/components/token-form"
import { Coins, Lock, LockOpen, Snowflake, PenLine } from "lucide-react"

interface TokenPreviewProps {
  config: TokenConfig
}

export function TokenPreview({ config }: TokenPreviewProps) {
  const formatSupply = (value: string) => {
    const num = Number(value)
    if (num >= 1e12) return (num / 1e12).toFixed(2) + " Trillion"
    if (num >= 1e9) return (num / 1e9).toFixed(2) + " Billion"
    if (num >= 1e6) return (num / 1e6).toFixed(2) + " Million"
    if (num >= 1e3) return (num / 1e3).toFixed(2) + " Thousand"
    return value
  }

  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader>
        <CardTitle>Token Preview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-6 rounded-xl border border-border/50 bg-background p-6">
          <div className="relative">
            {config.image ? (
              <img
                src={config.image || "/placeholder.svg"}
                alt={config.name || "Token"}
                className="h-24 w-24 rounded-full object-cover ring-4 ring-primary/20"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-secondary ring-4 ring-primary/20">
                <Coins className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
          </div>

          <div className="text-center">
            <h3 className="text-xl font-bold">{config.name || "Token Name"}</h3>
            <p className="font-mono text-sm text-primary">${config.symbol || "SYMBOL"}</p>
          </div>

          {config.description && (
            <p className="max-w-sm text-center text-sm text-muted-foreground">{config.description}</p>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant="secondary" className="gap-1">
              {config.isMutable ? <LockOpen className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              {config.isMutable ? "Mutable" : "Immutable"}
            </Badge>
            {config.hasMint && (
              <Badge variant="secondary" className="gap-1">
                <PenLine className="h-3 w-3" />
                Mint Auth
              </Badge>
            )}
            {config.hasFreeze && (
              <Badge variant="secondary" className="gap-1">
                <Snowflake className="h-3 w-3" />
                Freeze Auth
              </Badge>
            )}
          </div>

          <div className="grid w-full gap-3 rounded-lg border border-border/50 bg-input p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total Supply</span>
              <span className="font-mono font-medium">{formatSupply(config.totalSupply)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Decimals</span>
              <span className="font-mono font-medium">{config.decimals}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Network</span>
              <span className="font-medium text-primary">Solana</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
