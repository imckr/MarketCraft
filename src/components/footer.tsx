import Link from 'next/link'
import { Github, Twitter } from 'lucide-react'

export function Footer() {
  return (
    <footer className="w-full bg-black border-t border-white/10">
      <div className="w-full px-6 lg:px-12 py-12">
        <div className="flex flex-col md:flex-row justify-between gap-10">
          {/* Brand */}
          <div className="max-w-lg">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-white flex items-center justify-center">
                <span className="text-black font-bold text-sm">MC</span>
              </div>
              <span className="text-white font-semibold text-lg">MarketCraft</span>
            </div>
            <p className="text-white/40 text-sm leading-relaxed">
              Submit, backtest, and discover trading strategies. 
              Powered by real exchange data and professional-grade analytics.
            </p>
          </div>

          {/* Links */}
          <div className="md:text-right">
            <h4 className="text-white font-medium mb-4 text-sm uppercase tracking-wider">Platform</h4>
            <ul className="space-y-3">
              <li>
                <Link href="/marketplace" className="text-white/40 hover:text-white text-sm transition-colors">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link href="/submit" className="text-white/40 hover:text-white text-sm transition-colors">
                  Submit Strategy
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-white/40 hover:text-white text-sm transition-colors">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-white/30 text-sm">
            © {new Date().getFullYear()} MarketCraft. All rights reserved.
          </p>
          <div className="flex items-center space-x-4">
            <a href="#" className="text-white/30 hover:text-white transition-colors">
              <Twitter className="w-5 h-5" />
            </a>
            <a href="#" className="text-white/30 hover:text-white transition-colors">
              <Github className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
