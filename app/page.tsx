import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { StatsCard } from "@/components/stats-card"
import { Zap, Coins, Users, TrendingUp, ArrowRight, Shield, Clock, Layers } from "lucide-react"
import Link from "next/link"

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-24 sm:py-32">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_40%_at_50%_60%,rgba(0,200,200,0.1),transparent)]" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm text-primary">
                <Zap className="h-4 w-4" />
                Powered by Solana
              </div>
              <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-6xl">
                Launch Your Token on <span className="text-primary">Solana</span> in Minutes
              </h1>
              <p className="mt-6 text-pretty text-lg text-muted-foreground">
                Create, customize, and deploy SPL tokens without writing a single line of code. Full control over
                supply, decimals, mutability, and more.
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Button asChild size="lg" className="h-12 px-8 text-base">
                  <Link href="/create">
                    Create Token
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-12 px-8 text-base bg-transparent">
                  <Link href="/docs">View Documentation</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="border-y border-border/50 bg-card/30 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard
                title="Tokens Created"
                value="12,450+"
                description="Total tokens deployed"
                icon={Coins}
                trend={{ value: "12% this month", positive: true }}
              />
              <StatsCard
                title="Total Users"
                value="8,200+"
                description="Active wallet connections"
                icon={Users}
                trend={{ value: "8% this week", positive: true }}
              />
              <StatsCard title="Total Volume" value="$2.4M+" description="In token deployments" icon={TrendingUp} />
              <StatsCard title="Success Rate" value="99.9%" description="Deployment success rate" icon={Shield} />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Everything You Need</h2>
              <p className="mt-4 text-muted-foreground">
                A complete toolkit for creating and managing SPL tokens on Solana
              </p>
            </div>

            <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              <div className="group rounded-xl border border-border/50 bg-card/50 p-6 transition-colors hover:border-primary/30 hover:bg-card">
                <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">Fast Deployment</h3>
                <p className="text-sm text-muted-foreground">
                  Deploy your token in under 60 seconds. No complex setup or technical knowledge required.
                </p>
              </div>

              <div className="group rounded-xl border border-border/50 bg-card/50 p-6 transition-colors hover:border-primary/30 hover:bg-card">
                <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                  <Layers className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">Full Customization</h3>
                <p className="text-sm text-muted-foreground">
                  Control every aspect of your token: name, symbol, supply, decimals, and authority settings.
                </p>
              </div>

              <div className="group rounded-xl border border-border/50 bg-card/50 p-6 transition-colors hover:border-primary/30 hover:bg-card">
                <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">Secure & Audited</h3>
                <p className="text-sm text-muted-foreground">
                  Built on Solana&apos;s secure infrastructure with audited smart contracts and best practices.
                </p>
              </div>

              <div className="group rounded-xl border border-border/50 bg-card/50 p-6 transition-colors hover:border-primary/30 hover:bg-card">
                <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                  <Coins className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">Low Fees</h3>
                <p className="text-sm text-muted-foreground">
                  Take advantage of Solana&apos;s low transaction fees. Deploy tokens for a fraction of the cost.
                </p>
              </div>

              <div className="group rounded-xl border border-border/50 bg-card/50 p-6 transition-colors hover:border-primary/30 hover:bg-card">
                <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">Wallet Support</h3>
                <p className="text-sm text-muted-foreground">
                  Connect with Phantom, Solflare, Backpack, and other popular Solana wallets.
                </p>
              </div>

              <div className="group rounded-xl border border-border/50 bg-card/50 p-6 transition-colors hover:border-primary/30 hover:bg-card">
                <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                  <TrendingUp className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">Token Management</h3>
                <p className="text-sm text-muted-foreground">
                  View and manage all your created tokens from a single dashboard.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t border-border/50 bg-card/30 py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Ready to Launch?</h2>
              <p className="mt-4 text-muted-foreground">
                Start creating your SPL token today and join thousands of successful launches.
              </p>
              <Button asChild size="lg" className="mt-8 h-12 px-8 text-base">
                <Link href="/create">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
