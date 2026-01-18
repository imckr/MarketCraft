import { StrategyForm } from '@/components/strategy-form'

export default function SubmitPage() {
  return (
    <div className="w-full min-h-screen">
      {/* Header */}
      <div className="w-full px-6 lg:px-12 py-12 border-b border-white/10">
        <h1 className="text-4xl font-bold text-white mb-2">Submit Strategy</h1>
        <p className="text-white/40">
          Define your trading strategy parameters and we'll run an automatic backtest
        </p>
      </div>

      {/* Form Container */}
      <div className="w-full px-6 lg:px-12 py-12">
        <div className="max-w-2xl mx-auto">
          <StrategyForm />
        </div>
      </div>
    </div>
  )
}
