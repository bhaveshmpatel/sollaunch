import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Book, Wallet, Coins, Shield, Zap } from "lucide-react"

export default function DocsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
            <p className="mt-2 text-muted-foreground">Learn how to create and manage SPL tokens on Solana</p>
          </div>

          <div className="space-y-8">
            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Book className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Getting Started</CardTitle>
                    <CardDescription>Quick introduction to SolLaunch</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <p>
                  SolLaunch is a no-code platform for creating SPL tokens on the Solana blockchain. With SolLaunch, you
                  can create custom tokens with your own name, symbol, supply, and other parameters in just a few
                  clicks.
                </p>
                <p>To get started, simply connect your Solana wallet and navigate to the Create Token page.</p>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Wallet className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Wallet Connection</CardTitle>
                    <CardDescription>Supported wallets and connection</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <p>SolLaunch supports the following Solana wallets:</p>
                <ul className="list-inside list-disc space-y-2">
                  <li>
                    <strong>Phantom</strong> - The most popular Solana wallet
                  </li>
                  <li>
                    <strong>Solflare</strong> - Feature-rich wallet with staking support
                  </li>
                  <li>
                    <strong>Backpack</strong> - Multi-chain wallet with xNFT support
                  </li>
                </ul>
                <p>
                  Click the &quot;Connect Wallet&quot; button in the header to connect your wallet. Make sure you have
                  SOL in your wallet to cover transaction fees.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Coins className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Token Configuration</CardTitle>
                    <CardDescription>Understanding token parameters</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <div className="space-y-3">
                  <div>
                    <h4 className="font-medium text-foreground">Token Name</h4>
                    <p>The full name of your token (e.g., &quot;Solana&quot;)</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Symbol</h4>
                    <p>A short ticker symbol for your token (e.g., &quot;SOL&quot;)</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Total Supply</h4>
                    <p>The total number of tokens to be minted initially</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Decimals</h4>
                    <p>The number of decimal places (standard is 9 for SPL tokens)</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Shield className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Token Authority</CardTitle>
                    <CardDescription>Managing token permissions</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <div className="space-y-3">
                  <div>
                    <h4 className="font-medium text-foreground">Mutable Metadata</h4>
                    <p>
                      When enabled, you can update the token&apos;s metadata (name, symbol, image) after deployment.
                      Disable this for fully decentralized tokens.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Mint Authority</h4>
                    <p>
                      Allows you to mint additional tokens after the initial supply. Disable this for a fixed supply
                      token.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Freeze Authority</h4>
                    <p>
                      Enables the ability to freeze token accounts. This is typically used for regulated assets or
                      compliance purposes.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Zap className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Deployment</CardTitle>
                    <CardDescription>Creating your token on Solana</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <p>
                  Once you&apos;ve configured your token, click the &quot;Deploy Token&quot; button to create your token
                  on the Solana blockchain. The process involves:
                </p>
                <ol className="list-inside list-decimal space-y-2">
                  <li>Creating the token mint account</li>
                  <li>Creating the metadata account</li>
                  <li>Minting the initial supply to your wallet</li>
                  <li>Setting up authority permissions</li>
                </ol>
                <p>Estimated cost: ~0.06 SOL (may vary based on network conditions)</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
