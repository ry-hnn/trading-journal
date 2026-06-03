import { useNavigate } from 'react-router-dom'

const FEATURES = [
  {
    title: 'Log Your Trades',
    description: 'Record entries and exits with symbol, side, quantity, price, and date. Add notes and tags to capture your reasoning.',
  },
  {
    title: 'Track P&L Instantly',
    description: 'See profit and loss calculated automatically on every closed trade. Know exactly where you stand at a glance.',
  },
  {
    title: 'Understand Your Edge',
    description: 'Monitor your win rate, average position size, and total P&L over time to identify what is working.',
  },
]

export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="landing">

      {/* Nav */}
      <nav className="landing-nav">
        <span className="page-logo">Trade Clarity</span>
        <button className="btn-ghost" onClick={() => navigate('/login')}>Sign In</button>
      </nav>

      {/* Hero */}
      <section className="hero-section">
        <h1 className="hero-title">Your personal trading journal.</h1>
        <p className="hero-sub">
          Log trades, track performance, and understand your edge — all in one clean, simple tool.
        </p>
        <div className="hero-actions">
          <button className="btn-primary btn-lg" onClick={() => navigate('/login')}>
            Get Started
          </button>
          <button className="btn-ghost btn-lg" onClick={() => navigate('/login')}>
            Sign In
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="features-section">
        <div className="features-grid">
          {FEATURES.map(f => (
            <div key={f.title} className="feature-card">
              <h3 className="feature-title">{f.title}</h3>
              <p className="feature-desc">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <h2 className="cta-title">Start tracking your trades today.</h2>
        <button className="btn-primary btn-lg" onClick={() => navigate('/login')}>
          Get Started — it's free
        </button>
      </section>

    </div>
  )
}
