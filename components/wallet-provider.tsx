"use client";

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import type { Transaction } from "@solana/web3.js";
import { SOLANA_NETWORK } from "@/lib/solana";

export interface Token {
  id: string;
  name: string;
  symbol: string;
  description: string;
  image: string | null;
  supply: string;
  decimals: number;
  mintAddress: string;
  tokenAccount?: string;
  signature?: string;
  isMutable: boolean;
  hasMint: boolean;
  hasFreeze: boolean;
  createdAt: string;
  network: string;
}

interface WalletContextType {
  connected: boolean;
  connecting: boolean;
  publicKey: string | null;
  walletName: string | null;
  balance: number;
  connect: (walletType: "phantom" | "solflare" | "backpack") => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
  availableWallets: { name: string; icon: string; installed: boolean }[];
  createdTokens: Token[];
  addToken: (token: Omit<Token, "id" | "createdAt" | "network">) => Token;
  updateToken: (id: string, updates: Partial<Token>) => void;
  isRealWallet: boolean;
  signTransaction: ((transaction: Transaction) => Promise<Transaction>) | null;
  network: string;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

function getWalletProvider(walletType: "phantom" | "solflare" | "backpack"): any | null {
  if (typeof window === "undefined") return null;

  try {
    switch (walletType) {
      case "phantom":
        // Check for Phantom specifically
        if ((window as any).phantom?.solana) {
          return (window as any).phantom.solana;
        }
        // Fallback to window.solana if it's Phantom
        if ((window as any).solana?.isPhantom) {
          return (window as any).solana;
        }
        return null;
      case "solflare":
        return (window as any).solflare;
      case "backpack":
        return (window as any).backpack;
      default:
        return null;
    }
  } catch (error) {
    console.error("Error getting wallet provider:", error);
    return null;
  }
}

function detectInstalledWallets() {
  if (typeof window === "undefined") {
    return [
      { name: "Phantom", icon: "/phantom-icon.svg", installed: false },
      { name: "Solflare", icon: "/solflare-icon.svg", installed: false },
      { name: "Backpack", icon: "/backpack-icon.svg", installed: false },
    ];
  }

  return [
    {
      name: "Phantom",
      icon: "/phantom-icon.svg",
      installed: !!((window as any).phantom?.solana?.isPhantom || (window as any).solana?.isPhantom),
    },
    {
      name: "Solflare",
      icon: "/solflare-icon.svg",
      installed: !!(window as any).solflare?.isSolflare,
    },
    {
      name: "Backpack",
      icon: "/backpack-icon.svg",
      installed: !!(window as any).backpack,
    },
  ];
}

async function fetchBalanceFromAPI(publicKey: string): Promise<number> {
  try {
    const response = await fetch(`/api/solana/balance?publicKey=${publicKey}`);
    if (!response.ok) throw new Error("API request failed");
    const data = await response.json();
    return data.balance ?? 0;
  } catch (error) {
    console.error("[v0] Balance API error:", error);
    return 0;
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [balance, setBalance] = useState(0);
  const [createdTokens, setCreatedTokens] = useState<Token[]>([]);
  const [availableWallets, setAvailableWallets] = useState(detectInstalledWallets());
  const [isRealWallet, setIsRealWallet] = useState(false);
  const [walletProvider, setWalletProvider] = useState<any>(null);

  useEffect(() => {
    const checkWallets = () => {
      setAvailableWallets(detectInstalledWallets());
    };

    checkWallets();
    const timeout = setTimeout(checkWallets, 500);

    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!walletProvider) return;

    const handleDisconnect = () => {
      setConnected(false);
      setPublicKey(null);
      setWalletName(null);
      setBalance(0);
      setIsRealWallet(false);
      setWalletProvider(null);
    };

    try {
      walletProvider.on?.("disconnect", handleDisconnect);
      return () => {
        walletProvider.off?.("disconnect", handleDisconnect);
      };
    } catch {
      // Ignore listener errors
    }
  }, [walletProvider]);

  const refreshBalance = useCallback(async () => {
    if (publicKey && isRealWallet) {
      const newBalance = await fetchBalanceFromAPI(publicKey);
      setBalance(newBalance);
    }
  }, [publicKey, isRealWallet]);

  useEffect(() => {
    if (connected && isRealWallet && publicKey) {
      refreshBalance();
      const interval = setInterval(refreshBalance, 10000); // Every 10 seconds
      return () => clearInterval(interval);
    }
  }, [connected, isRealWallet, publicKey, refreshBalance]);

  const connect = useCallback(async (walletType: "phantom" | "solflare" | "backpack") => {
    setConnecting(true);

    try {
      const provider = getWalletProvider(walletType);

      if (provider) {
        let response;
        try {
          response = await provider.connect();
        } catch (err: any) {
          if (err.code === 4001) {
            throw new Error("User rejected the connection request");
          }
          throw err;
        }

        const pubKey = response.publicKey.toString();

        setPublicKey(pubKey);
        setConnected(true);
        setWalletName(walletType.charAt(0).toUpperCase() + walletType.slice(1));
        setIsRealWallet(true);
        setWalletProvider(provider);

        try {
          const bal = await fetchBalanceFromAPI(pubKey);
          setBalance(bal);
        } catch (balanceErr) {
          console.error("Failed to fetch balance after connection:", balanceErr);
          // valid connection even if balance fails
        }
      } else {
        throw new Error(`${walletType.charAt(0).toUpperCase() + walletType.slice(1)} is not installed`);
      }
    } catch (error: any) {
      console.error("[v0] Wallet connection failed:", error);
      setConnecting(false);
      throw error; // Re-throw to be caught by the UI
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    if (walletProvider && isRealWallet) {
      try {
        await walletProvider.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }

    setConnected(false);
    setPublicKey(null);
    setWalletName(null);
    setBalance(0);
    setIsRealWallet(false);
    setWalletProvider(null);
  }, [walletProvider, isRealWallet]);

  const signTransaction = useCallback(
    async (transaction: Transaction): Promise<Transaction> => {
      if (!walletProvider || !isRealWallet) {
        throw new Error("Wallet not connected");
      }
      try {
        return await walletProvider.signTransaction(transaction);
      } catch (error) {
        console.error("Error signing transaction inside WalletProvider:", error);
        throw error;
      }
    },
    [walletProvider, isRealWallet],
  );

  const addToken = useCallback((tokenData: Omit<Token, "id" | "createdAt" | "network">): Token => {
    const newToken: Token = {
      ...tokenData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString().split("T")[0],
      network: SOLANA_NETWORK,
    };
    setCreatedTokens((prev) => [newToken, ...prev]);
    return newToken;
  }, []);

  const updateToken = useCallback((id: string, updates: Partial<Token>) => {
    setCreatedTokens((prev) => prev.map((token) => (token.id === id ? { ...token, ...updates } : token)));
  }, []);

  return (
    <WalletContext.Provider
      value={{
        connected,
        connecting,
        publicKey,
        walletName,
        balance,
        connect,
        disconnect,
        refreshBalance,
        availableWallets,
        createdTokens,
        addToken,
        updateToken,
        isRealWallet,
        signTransaction: isRealWallet ? signTransaction : null,
        network: SOLANA_NETWORK,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}
