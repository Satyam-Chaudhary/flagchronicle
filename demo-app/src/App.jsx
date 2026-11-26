import { useEffect, useState } from 'react'
import flagsmith from '@flagsmith/flagsmith'

const features = [
  'xray_banner_promo',
  'enterprise_analytics_card',
  'pricing_config',
  'smart_discount_engine',
]

function App() {
  const [flags, setFlags] = useState({})
  const [loading, setLoading] = useState(true)
  const [identity, setIdentity] = useState('user_123')
  const [identityTier, setIdentityTier] = useState('free')
  const [error, setError] = useState(null)

  useEffect(() => {
    flagsmith.init({
      environmentID: import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY,
      cacheFlags: false,
      onChange: () => {
        refreshFlags()
        setLoading(false)
      },
    })

    return () => {
      flagsmith.stopListening?.()
    }
  }, [])

  function refreshFlags() {
    const evaluated = {}

    for (const name of features) {
      evaluated[name] = {
        enabled: flagsmith.hasFeature(name),
        value: flagsmith.getValue(name),
      }
    }

    setFlags(evaluated)
  }

  async function identifyUser() {
    try {
      setLoading(true)
      setError(null)

      await flagsmith.identify(identity, {
        tier: identityTier,
      })

      refreshFlags()
      setLoading(false)
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  const isEnabled = (name) => flags[name]?.enabled ?? false

  const pricingConfig = flags.pricing_config?.value

  return (
    <div className="app-shell">
      <div className="ambient ambient-one"></div>
      <div className="ambient ambient-two"></div>

      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <span>F</span>
          </div>

          <div>
            <div className="brand-name">FlagChronicle</div>
            <div className="brand-subtitle">DEMO ENVIRONMENT</div>
          </div>
        </div>

        <div className="topbar-right">
          <div className="connection-status">
            <span className="status-dot"></span>
            Flagsmith Connected
          </div>

          <div className="avatar">SC</div>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-dot"></span>
              LIVE FEATURE ENVIRONMENT
            </div>

            <h1>
              Your experience,
              <br />
              <span>controlled by flags.</span>
            </h1>

            <p>
              Explore a live application powered by feature flags.
              Every feature you see is evaluated by Flagsmith.
            </p>
          </div>

          <div className="hero-badge">
            <div className="badge-icon">◈</div>
            <div>
              <span className="badge-label">POWERED BY</span>
              <strong>Flagsmith</strong>
            </div>
          </div>
        </section>

        {isEnabled('xray_banner_promo') && (
          <section className="promo-banner" data-flag="xray_banner_promo">
            <div className="promo-icon">✦</div>

            <div className="promo-copy">
              <strong>Early access is here</strong>
              <span>
                Discover the next generation of analytics. Limited-time
                launch offer.
              </span>
            </div>

            <button className="promo-button">Explore offer →</button>
          </section>
        )}

        <section className="section-heading">
          <div>
            <span className="section-label">OVERVIEW</span>
            <h2>Your workspace</h2>
          </div>

          <span className="live-pill">
            <span className="status-dot"></span>
            LIVE
          </span>
        </section>

        <section className="grid-layout">
          <div className="main-column">
            <div className="card analytics-card" data-flag="enterprise_analytics_card">
              <div className="card-top">
                <div>
                  <span className="card-label">PERFORMANCE</span>
                  <h3>Analytics overview</h3>
                </div>

                <div className="card-icon violet">▥</div>
              </div>

              {isEnabled('enterprise_analytics_card') ? (
                <>
                  <div className="analytics-metrics">
                    <div className="metric">
                      <span>Revenue</span>
                      <strong>₹2,48,590</strong>
                      <small className="positive">↑ 12.8%</small>
                    </div>

                    <div className="metric">
                      <span>Conversion</span>
                      <strong>4.82%</strong>
                      <small className="positive">↑ 0.6%</small>
                    </div>

                    <div className="metric">
                      <span>Customers</span>
                      <strong>1,284</strong>
                      <small className="positive">↑ 8.2%</small>
                    </div>
                  </div>

                  <div className="chart">
                    <div className="chart-grid">
                      <div className="chart-line"></div>
                      <div className="chart-line"></div>
                      <div className="chart-line"></div>
                      <div className="chart-line"></div>
                    </div>

                    <div className="chart-bars">
                      {[38, 52, 44, 70, 58, 84, 64, 92, 76, 100, 86, 110].map(
                        (height, index) => (
                          <div
                            key={index}
                            className="chart-bar"
                            style={{ height: `${height}px` }}
                          ></div>
                        ),
                      )}
                    </div>
                  </div>

                  <div className="chart-footer">
                    <span>Last 12 months</span>
                    <span>Revenue growth</span>
                  </div>
                </>
              ) : (
                <div className="locked-feature">
                  <div className="lock-icon">⌑</div>
                  <h3>Analytics is locked</h3>
                  <p>
                    This feature is available to Enterprise customers.
                    Upgrade your account to unlock advanced insights.
                  </p>
                  <button className="secondary-button">
                    Explore Enterprise
                  </button>
                </div>
              )}
            </div>

            <div className="card pricing-card" data-flag="pricing_config">
              <div className="card-top">
                <div>
                  <span className="card-label">CONFIGURATION</span>
                  <h3>Pricing details</h3>
                </div>

                <div className="card-icon cyan">₹</div>
              </div>

              <div className="price-display">
                <span className="price-label">Product price</span>
                <strong>₹1,499</strong>
                <span className="price-caption">Inclusive of applicable taxes</span>
              </div>

              <div className="price-details">
                <div className="detail-row">
                  <span>Tax rate</span>
                  <strong>
                    {pricingConfig?.tax_rate != null
                      ? `${pricingConfig.tax_rate * 100}%`
                      : '—'}
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Discount multiplier</span>
                  <strong>
                    {pricingConfig?.discount_multiplier ?? '—'}
                  </strong>
                </div>
              </div>

              <div className="config-footer">
                <span className="config-indicator"></span>
                Remote configuration
              </div>
            </div>
          </div>

          <aside className="side-column">
            <div className="card checkout-card" data-flag="smart_discount_engine">
              <div className="card-top">
                <div>
                  <span className="card-label">CHECKOUT</span>
                  <h3>Smart discounts</h3>
                </div>

                <div className="card-icon orange">✧</div>
              </div>

              {isEnabled('smart_discount_engine') ? (
                <div className="discount-active">
                  <div className="discount-tag">SMART ENGINE ACTIVE</div>
                  <div className="discount-price">
                    <span>₹1,499</span>
                    <strong>₹1,199</strong>
                  </div>
                  <p>Personalized discounts have been applied.</p>
                </div>
              ) : (
                <div className="discount-inactive">
                  <div className="discount-illustration">%</div>
                  <h3>Smart discounts</h3>
                  <p>
                    Intelligent pricing and personalized discounts
                    are currently unavailable.
                  </p>
                </div>
              )}

              <button className="checkout-button">
                Proceed to checkout <span>→</span>
              </button>

              <div className="secure-text">⌑ Secure checkout</div>
            </div>

            <div className="card identity-card">
              <div className="card-top">
                <div>
                  <span className="card-label">IDENTITY</span>
                  <h3>Evaluation context</h3>
                </div>

                <div className="card-icon green">◉</div>
              </div>

              <div className="identity-fields">
                <label>
                  Identifier
                  <input
                    value={identity}
                    onChange={(e) => setIdentity(e.target.value)}
                  />
                </label>

                <label>
                  Tier
                  <select
                    value={identityTier}
                    onChange={(e) => setIdentityTier(e.target.value)}
                  >
                    <option value="free">Free</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </label>
              </div>

              <button
                className="secondary-button full-width"
                onClick={identifyUser}
                disabled={loading}
              >
                {loading ? 'Evaluating...' : 'Evaluate identity ↗'}
              </button>

              <p className="identity-hint">
                Change identity traits to evaluate targeted features.
              </p>
            </div>

            <div className="card flag-summary">
              <div className="card-top">
                <div>
                  <span className="card-label">FEATURE FLAGS</span>
                  <h3>Flag status</h3>
                </div>
              </div>

              {features.map((name) => (
                <div className="flag-row" key={name}>
                  <div>
                    <span className="flag-name">{name}</span>
                  </div>

                  <span
                    className={`flag-status ${
                      flags[name]?.enabled ? 'enabled' : 'disabled'
                    }`}
                  >
                    {flags[name]?.enabled ? 'ON' : 'OFF'}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        </section>

        {error && (
          <div className="error-message">
            Evaluation error: {error}
          </div>
        )}

        <footer className="footer">
          <span>FlagChronicle · Local development environment</span>
          <span>Built for Toggle Wars</span>
        </footer>
      </main>
    </div>
  )
}

export default App