'use client'

import Link from 'next/link'
import { useAppKit, useAppKitAccount } from '@reown/appkit/react'
import { useDisconnect } from 'wagmi'
import { Wallet, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'

export function Navbar() {
  const { open } = useAppKit()
  const { address, isConnected } = useAppKitAccount()
  const { disconnect } = useDisconnect()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-black border-b border-white/10">
      <div className="w-full px-6 lg:px-12">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded bg-white flex items-center justify-center">
              <span className="text-black font-bold text-sm">MC</span>
            </div>
            <span className="text-white font-semibold text-lg tracking-tight">MarketCraft</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-10">
            <Link href="/marketplace" className="text-white/60 hover:text-white transition-colors text-sm font-medium">
              Marketplace
            </Link>
            <Link href="/submit" className="text-white/60 hover:text-white transition-colors text-sm font-medium">
              Submit Strategy
            </Link>
            {isConnected && (
              <Link href="/dashboard" className="text-white/60 hover:text-white transition-colors text-sm font-medium">
                Dashboard
              </Link>
            )}
          </div>

          {/* Wallet Button */}
          <div className="flex items-center space-x-4">
            {isConnected && address ? (
              <div className="flex items-center space-x-3">
                {/* Click to open account modal */}
                <button
                  onClick={() => open({ view: 'Account' })}
                  className="hidden sm:flex items-center space-x-2 px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                >
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-white/80 text-sm font-mono">{formatAddress(address)}</span>
                </button>
                <button
                  onClick={() => disconnect()}
                  className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
                  title="Disconnect"
                >
                  <LogOut className="w-4 h-4 text-white/60" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => open()}
                className="flex items-center space-x-2 px-5 py-2 bg-white text-black font-medium text-sm hover:bg-white/90 transition-all"
              >
                <Wallet className="w-4 h-4" />
                <span>Connect Wallet</span>
              </button>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 bg-white/5 hover:bg-white/10 border border-white/10"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-white" />
              ) : (
                <Menu className="w-5 h-5 text-white" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-1 border-t border-white/10">
            <Link
              href="/marketplace"
              className="block px-4 py-3 text-white/60 hover:text-white hover:bg-white/5"
              onClick={() => setMobileMenuOpen(false)}
            >
              Marketplace
            </Link>
            <Link
              href="/submit"
              className="block px-4 py-3 text-white/60 hover:text-white hover:bg-white/5"
              onClick={() => setMobileMenuOpen(false)}
            >
              Submit Strategy
            </Link>
            {isConnected && (
              <Link
                href="/dashboard"
                className="block px-4 py-3 text-white/60 hover:text-white hover:bg-white/5"
                onClick={() => setMobileMenuOpen(false)}
              >
                Dashboard
              </Link>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}
