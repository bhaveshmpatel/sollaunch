import { type NextRequest, NextResponse } from "next/server"
import { Connection, PublicKey } from "@solana/web3.js"

const RPC_ENDPOINTS = [
  "https://solana-devnet.g.alchemy.com/v2/-uYBWLBV3jMzW5IBmjOZt",
  "https://api.devnet.solana.com",
  "https://rpc.ankr.com/solana_devnet",
]

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const publicKey = searchParams.get("publicKey")

  if (!publicKey) {
    return NextResponse.json({ error: "Public key required" }, { status: 400 })
  }

  try {
    new PublicKey(publicKey) // Validate public key format
  } catch {
    return NextResponse.json({ error: "Invalid public key" }, { status: 400 })
  }

  for (const rpc of RPC_ENDPOINTS) {
    try {
      const connection = new Connection(rpc, "confirmed")
      const balance = await connection.getBalance(new PublicKey(publicKey))
      return NextResponse.json({
        balance: balance / 1_000_000_000,
        network: "devnet",
      })
    } catch (error) {
      console.error(`[v0] RPC ${rpc} failed:`, error)
      continue
    }
  }

  return NextResponse.json({ error: "Failed to fetch balance" }, { status: 500 })
}
