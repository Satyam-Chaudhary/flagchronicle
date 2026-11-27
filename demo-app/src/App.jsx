import { useEffect, useState } from 'react'
import flagsmith from '@flagsmith/flagsmith'
import './App.css'
import FlagChronicle from '../../package/src/index.js'


window.FlagChronicle = FlagChronicle

const FLAG_NAMES = [
  'xray_banner_promo',
  'enterprise_analytics_card',
  'pricing_config',
  'smart_discount_engine',
]

const USERS = [
  { id: 'user_123', name: 'Alex Morgan', tier: 'free', initials: 'AM' },
  { id: 'user_enterprise', name: 'Sarah Chen', tier: 'enterprise', initials: 'SC' },
  { id: 'user_premium', name: 'Jordan Lee', tier: 'premium', initials: 'JL' },
]

function getFlagSnapshot() {
  const snapshot = {}

  for (const name of FLAG_NAMES) {
    snapshot[name] = {
      enabled: flagsmith.hasFeature(name),
      value: flagsmith.getValue(name),
    }
  }

  return snapshot
}

function App() {
  const [flags, setFlags] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedUser, setSelectedUser] = useState(() => {
  const savedUserId = localStorage.getItem('pulseboard-user')

  return USERS.find((user) => user.id === savedUserId) ?? USERS[0]
})

useEffect(() => {
  let mounted = true

  async function initialize() {
    FlagChronicle.attach({ flagsmith })

    await flagsmith.init({
      environmentID: import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY,
      api: 'http://localhost:8000/api/v1/',
      cacheFlags: false,
      onChange: () => {
        if (!mounted) return

        setFlags(getFlagSnapshot())
        setLoading(false)
      },
    })

    try {
      await flagsmith.identify(selectedUser.id, {
        tier: selectedUser.tier,
      })

      if (mounted) {
        setFlags(getFlagSnapshot())
        setLoading(false)
      }
    } catch (err) {
      if (mounted) {
        setError(err.message || 'Failed to restore identity')
        setLoading(false)
      }
    }
  }

  initialize()

  return () => {
    mounted = false
    flagsmith.stopListening?.()
  }
}, [])

  async function switchUser(user) {
    setSelectedUser(user)
    localStorage.setItem('pulseboard-user', user.id)
    setLoading(true)
    setError('')

    try {
      await flagsmith.identify(user.id, {
        tier: user.tier,
      })

      setFlags(getFlagSnapshot())
      setLoading(false)
    } catch (err) {
      setError(err.message || 'Failed to change identity')
      setLoading(false)
    }
  }

  const isEnabled = (name) => flags[name]?.enabled ?? false
  const rawPricingConfig = flags.pricing_config?.value

  let pricingConfig = {}

  try {
    pricingConfig =
      typeof rawPricingConfig === 'string'
        ? JSON.parse(rawPricingConfig)
        : rawPricingConfig ?? {}
  } catch (error) {
    console.error('Failed to parse pricing config:', error)
  }

  const taxRate = pricingConfig?.tax_rate ?? 0.18
  const discountMultiplier = pricingConfig?.discount_multiplier ?? 1

  return (
    <div className="pulseboard">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">
            <span>P</span>
          </div>
          <span className="brand-name">pulseboard</span>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-icon">W</div>
          <div className="workspace-info">
            <strong>Acme Studio</strong>
            <span>Workspace</span>
          </div>
          <span className="switcher-chevron">⌄</span>
        </div>

        <div className="nav-section">
          <span className="nav-heading">WORKSPACE</span>

          <a className="nav-item active" href="#">
            <span className="nav-icon">▦</span>
            Overview
          </a>

          <a className="nav-item" href="#">
            <span className="nav-icon">◫</span>
            Projects
          </a>

          <a className="nav-item" href="#">
            <span className="nav-icon">◷</span>
            Reports
          </a>

          <a className="nav-item" href="#">
            <span className="nav-icon">⌘</span>
            Integrations
          </a>
        </div>

        <div className="nav-section">
          <span className="nav-heading">MANAGEMENT</span>

          <a className="nav-item" href="#">
            <span className="nav-icon">♙</span>
            Team
          </a>

          <a className="nav-item" href="#">
            <span className="nav-icon">⚙</span>
            Settings
          </a>
        </div>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>
            <strong>Unlock more insights</strong>
            <p>Get more from your workspace with advanced analytics.</p>
            <button className="upgrade-button">Explore plans →</button>
          </div>

          <div className="sidebar-user">
            <div className="user-avatar">{selectedUser.initials}</div>
            <div className="sidebar-user-info">
              <strong>{selectedUser.name}</strong>
              <span>{selectedUser.tier} account</span>
            </div>
            <span className="user-menu">•••</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>Overview</strong>
          </div>

          <div className="topbar-actions">
            <button className="icon-button" aria-label="Notifications">
              ♧
            </button>
            <button className="help-button">Help</button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-section">
            <div>
              <div className="date-label">MONDAY, NOVEMBER 26</div>
              <h1>Good morning, {selectedUser.name.split(' ')[0]} <span>✦</span></h1>
              <p>Here's what's happening across your workspace today.</p>
            </div>

            <button className="primary-button">
              <span>＋</span> New project
            </button>
          </section>

          <section className="identity-toolbar">
            <div className="identity-label">
              <span className="identity-indicator"></span>
              <strong>Preview identity</strong>
              <span className="identity-note">
                Test feature targeting
              </span>
            </div>

            <div className="identity-controls">
              {USERS.map((user) => (
                <button
                  key={user.id}
                  className={`identity-chip ${selectedUser.id === user.id ? 'selected' : ''
                    }`}
                  onClick={() => switchUser(user)}
                >
                  <span className="chip-avatar">{user.initials}</span>
                  {user.tier}
                </button>
              ))}
            </div>
          </section>

          {error && <div className="error-banner">{error}</div>}

          {loading && (
            <div className="loading-banner">
              <span className="spinner"></span>
              Loading feature configuration…
            </div>
          )}

          {/* Flag-controlled promotional banner.
              The wrapper is intentionally always mounted for X-Ray. */}
          <div data-flag="xray_banner_promo" className="flag-wrapper">
            {isEnabled('xray_banner_promo') && (
              <section className="promo-banner">
                <div className="promo-art">
                  <span>✦</span>
                </div>

                <div className="promo-content">
                  <div className="promo-label">LIMITED RELEASE</div>
                  <strong>Your workspace, supercharged.</strong>
                  <p>
                    Explore the latest tools designed to help your team
                    move faster.
                  </p>
                </div>

                <button className="promo-action">
                  Discover what's new <span>→</span>
                </button>

                <div className="promo-decoration">✦</div>
              </section>
            )}
          </div>

          <section className="section-header">
            <div>
              <h2>Workspace overview</h2>
              <p>Your workspace performance at a glance.</p>
            </div>

            <button className="date-filter">
              ◷ Last 30 days <span>⌄</span>
            </button>
          </section>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-title">Total revenue</span>
                <span className="stat-icon revenue">₹</span>
              </div>
              <div className="stat-value">₹2,48,590</div>
              <div className="stat-foot">
                <span className="growth">↗ 12.8%</span>
                <span>vs. previous month</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-title">Active customers</span>
                <span className="stat-icon customers">♙</span>
              </div>
              <div className="stat-value">1,284</div>
              <div className="stat-foot">
                <span className="growth">↗ 8.2%</span>
                <span>vs. previous month</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-title">Conversion rate</span>
                <span className="stat-icon conversion">%</span>
              </div>
              <div className="stat-value">4.82%</div>
              <div className="stat-foot">
                <span className="growth">↗ 0.6%</span>
                <span>vs. previous month</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-title">Projects</span>
                <span className="stat-icon projects">▦</span>
              </div>
              <div className="stat-value">24</div>
              <div className="stat-foot">
                <span className="neutral">8 active</span>
                <span>across workspace</span>
              </div>
            </div>
          </div>

          {/* Analytics flag wrapper remains present regardless of flag state */}
          <div data-flag="enterprise_analytics_card" className="flag-wrapper">
            <section className="analytics-section">
              {isEnabled('enterprise_analytics_card') ? (
                <div className="analytics-card">
                  <div className="section-header inside-card">
                    <div>
                      <div className="feature-label">
                        <span className="feature-dot enabled"></span>
                        FLAG ENABLED
                      </div>
                      <h2>Advanced analytics</h2>
                      <p>Performance insights for your workspace.</p>
                    </div>

                    <button className="secondary-button">Export report ↗</button>
                  </div>

                  <div className="analytics-chart">
                    <div className="chart-summary">
                      <div>
                        <span className="chart-label">Revenue</span>
                        <strong>₹2,48,590</strong>
                      </div>
                      <span className="growth chart-growth">↗ 12.8%</span>
                    </div>

                    <div className="chart-bars">
                      {[38, 54, 47, 68, 58, 82, 69, 93, 76, 106, 88, 120].map(
                        (height, index) => (
                          <div className="chart-column" key={index}>
                            <div
                              className="chart-bar"
                              style={{ height: `${height}px` }}
                            ></div>
                            <span>
                              {[
                                'Jan',
                                'Feb',
                                'Mar',
                                'Apr',
                                'May',
                                'Jun',
                                'Jul',
                                'Aug',
                                'Sep',
                                'Oct',
                                'Nov',
                                'Dec',
                              ][index]}
                            </span>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="locked-card">
                  <div className="locked-illustration">
                    <div className="lock-symbol">⌑</div>
                    <div className="lock-orbit"></div>
                  </div>

                  <div className="locked-content">
                    <div className="feature-label">
                      <span className="feature-dot disabled"></span>
                      FLAG DISABLED
                    </div>

                    <h2>Advanced analytics</h2>
                    <p>
                      Unlock detailed performance metrics, revenue trends
                      and customer insights for your business.
                    </p>

                    <button className="secondary-button">
                      Upgrade your plan →
                    </button>
                  </div>

                  <div className="locked-preview">
                    <div className="preview-line long"></div>
                    <div className="preview-line"></div>
                    <div className="preview-bars">
                      {[35, 50, 30, 70, 48, 80].map((height, i) => (
                        <div
                          key={i}
                          className="preview-bar"
                          style={{ height: `${height}px` }}
                        ></div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Configuration flag wrapper */}
          <div data-flag="pricing_config" className="flag-wrapper">
            <section className="pricing-card">
              <div className="pricing-header">
                <div>
                  <div className="feature-label">
                    <span className={`feature-dot ${isEnabled('pricing_config') ? 'enabled' : 'disabled'
                      }`}></span>
                    CONFIGURATION FLAG
                  </div>
                  <h2>Pricing configuration</h2>
                  <p>Pricing behavior driven by remote configuration.</p>
                </div>

                <div className="pricing-icon">₹</div>
              </div>

              <div className="pricing-details">
                <div className="pricing-item">
                  <span>Tax rate</span>
                  <strong>{(Number(taxRate) * 100).toFixed(0)}%</strong>
                </div>

                <div className="pricing-item">
                  <span>Discount multiplier</span>
                  <strong>{Number(discountMultiplier).toFixed(2)}×</strong>
                </div>

                <div className="pricing-item">
                  <span>Configuration status</span>
                  <strong className={`status-text ${isEnabled('pricing_config') ? 'status-on' : 'status-off'
                    }`}>
                    {isEnabled('pricing_config') ? 'Active' : 'Inactive'}
                  </strong>
                </div>
              </div>
            </section>
          </div>

          {/* Smart discount flag wrapper */}
          <div data-flag="smart_discount_engine" className="flag-wrapper">
            <section className="discount-card">
              <div className="discount-header">
                <div className="discount-icon">✧</div>
                <div>
                  <div className="feature-label">
                    <span className={`feature-dot ${isEnabled('smart_discount_engine') ? 'enabled' : 'disabled'
                      }`}></span>
                    EXPERIMENTAL FEATURE
                  </div>
                  <h2>Smart discount engine</h2>
                </div>
              </div>

              {isEnabled('smart_discount_engine') ? (
                <div className="discount-active">
                  <div className="active-banner">
                    <span>✦</span>
                    Smart discounts are active for this user.
                  </div>
                  <p>
                    Personalized discounts are being calculated for your
                    current identity.
                  </p>
                </div>
              ) : (
                <div className="discount-inactive">
                  <p>
                    The smart discount engine is currently unavailable
                    for this identity.
                  </p>
                  <span className="disabled-badge">Currently disabled</span>
                </div>
              )}
            </section>
          </div>

          <footer className="page-footer">
            <span>Pulseboard © 2026</span>
            <span>Demo application for FlagChronicle</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
