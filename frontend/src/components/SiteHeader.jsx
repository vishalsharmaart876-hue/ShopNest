export default function SiteHeader({
  view,
  user,
  theme,
  search,
  cartCount,
  onView,
  onDiscover,
  onSearch,
  onThemeToggle,
  onOrders,
  onSeller,
  onAdmin,
  onSignIn,
  onSignOut,
  onCart,
}) {
  return (
    <header className="site-header">
      <button
        className="brand"
        onClick={() => onView("home")}
        aria-label="ShopNest home"
      >
        <img className="brand-logo" src="/shopnest-logo.svg" alt="" />
        <span>
          shopnest<span className="brand-dot">.</span>
        </span>
      </button>

      <nav className="main-nav" aria-label="Main navigation">
        <button
          className={view === "home" ? "nav-link active" : "nav-link"}
          onClick={() => onView("home")}
        >
          Home
        </button>
        <button
          className={view === "discover" ? "nav-link active" : "nav-link"}
          onClick={onDiscover}
        >
          Discover
        </button>
        <button className="nav-link" onClick={onDiscover}>
          Shop all
        </button>
        {user && (
          <button
            className={view === "orders" ? "nav-link active" : "nav-link"}
            onClick={onOrders}
          >
            My orders
          </button>
        )}
        <button
          className={view === "seller" ? "nav-link active" : "nav-link"}
          onClick={onSeller}
        >
          Sell with us
        </button>
        {user?.role === "admin" && (
          <button
            className={view === "admin" ? "nav-link active" : "nav-link"}
            onClick={onAdmin}
          >
            Dashboard
          </button>
        )}
      </nav>

      <div className="header-actions">
        <label className="header-search">
          <span aria-hidden="true">⌕</span>
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search pieces"
            aria-label="Search products"
          />
        </label>
        <button
          className="theme-toggle"
          onClick={onThemeToggle}
          aria-label={`Switch to ${theme === "day" ? "dark" : "light"} theme`}
          title={`Switch to ${theme === "day" ? "dark" : "light"} theme`}
        >
          <span aria-hidden="true">{theme === "day" ? "☾" : "☀"}</span>
        </button>
        {user ? (
          <div className="account-wrap">
            <span className="account-greeting">Hi, {user.name.split(" ")[0]}</span>
            <button className="text-button" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        ) : (
          <button className="sign-in" onClick={onSignIn}>
            Sign in <span>↗</span>
          </button>
        )}
        <button
          className="bag-button"
          onClick={onCart}
          aria-label={`Shopping bag, ${cartCount} items`}
        >
          <span className="bag-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" focusable="false">
              <path d="M2.5 3.25h2l2.3 11.3a1.9 1.9 0 0 0 1.85 1.52h9.52a1.9 1.9 0 0 0 1.83-1.39L22 7H6" />
              <path d="M11 8.7v4.6m4-4.6v4.6m4-4.6v4.6" />
              <circle cx="9.4" cy="20" r="1.45" />
              <circle cx="18.2" cy="20" r="1.45" />
            </svg>
          </span>
          <span className="bag-label">Bag</span>
          <span className="bag-count">{cartCount}</span>
        </button>
      </div>

      <button
        className="mobile-account"
        onClick={() => (user ? onSignOut() : onSignIn())}
      >
        {user ? "Sign out" : "Sign in"}
      </button>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button onClick={() => onView("home")}>Home</button>
        <button onClick={onDiscover}>Discover</button>
        {user && <button onClick={onOrders}>Orders</button>}
        <button onClick={onSeller}>Sell with us</button>
        {user?.role === "admin" && <button onClick={onAdmin}>Dashboard</button>}
      </nav>
    </header>
  );
}
