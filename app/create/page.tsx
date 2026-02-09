import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { TokenForm } from "@/components/token-form"

export default function CreateTokenPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Create Token</h1>
            <p className="mt-2 text-muted-foreground">Configure and deploy your SPL token on Solana</p>
          </div>

          <TokenForm />
        </div>
      </main>

      <Footer />
    </div>
  )
}
