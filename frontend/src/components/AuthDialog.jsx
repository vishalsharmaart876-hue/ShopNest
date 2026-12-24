import { useRef } from "react";

export default function AuthDialog({
  mode,
  role,
  busy,
  onClose,
  onModeChange,
  onRoleChange,
  onSubmit,
  onResend,
}) {
  const formRef = useRef(null);
  const isRegister = mode === "register";
  const isVerify = mode === "verify";

  const heading = isRegister
    ? role === "seller"
      ? "Open your shop."
      : "Make yourself at home."
    : isVerify
      ? "Check your inbox."
      : "Good to see you.";

  return (
    <div
      className="overlay modal-overlay auth-overlay"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="auth-card" aria-label="ShopNest account">
        <button
          className="close-button auth-close"
          onClick={onClose}
          aria-label="Close sign in"
        >
          ×
        </button>

        <aside className="auth-showcase">
          <div className="auth-brand">
            <img className="auth-brand-image" src="/shopnest-logo.svg" alt="" /> shopnest<span>.</span>
          </div>
          <div className="auth-orbit" aria-hidden="true">
            <div className="auth-orbit-core">✳</div>
            <i className="orbit-dot orbit-dot-one" />
            <i className="orbit-dot orbit-dot-two" />
            <i className="orbit-dot orbit-dot-three" />
          </div>
          <div className="auth-showcase-copy">
            <span className="auth-kicker">A LITTLE MORE LOVELY</span>
            <h2>
              Good things
              <br />
              <em>start here.</em>
            </h2>
            <p>
              Find thoughtful everyday pieces, save your favorites, and keep every order
              in one place.
            </p>
          </div>
          <div className="auth-showcase-footer">
            <span>SHOP WITH INTENTION</span>
            <span>01 / 03</span>
          </div>
        </aside>

        <div className="auth-form-panel">
          <div className="auth-mobile-brand">
            <img className="auth-brand-image" src="/shopnest-logo.svg" alt="" /> shopnest<span>.</span>
          </div>
          <div className="auth-form-heading">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              {isRegister
                ? role === "seller"
                  ? "SELL WITH SHOPNEST"
                  : "YOUR FAVORITES, TOGETHER"
                : isVerify
                  ? "ONE LAST LITTLE STEP"
                  : "WELCOME BACK"}
            </div>
            <h1>{heading}</h1>
            <p>
              {isRegister
                ? role === "seller"
                  ? "Create a seller account and submit your first product listing."
                  : "Create an account to keep your good finds close."
                : isVerify
                  ? "Enter the six digit code we sent to your email address."
                  : "Sign in to pick up where you left off."}
            </p>
          </div>

          <form className="form-stack auth-form" ref={formRef} onSubmit={onSubmit}>
            {isRegister && (
              <>
                <label>
                  Your name
                  <input
                    name="name"
                    required
                    autoComplete="name"
                    placeholder="Alex Morgan"
                  />
                </label>
                <label>
                  Account type
                  <select
                    name="role"
                    value={role}
                    onChange={(event) => onRoleChange(event.target.value)}
                  >
                    <option value="user">Shop as a customer</option>
                    <option value="seller">Sell on ShopNest</option>
                  </select>
                </label>
              </>
            )}
            <label>
              Email address
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            {!isVerify && (
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  minLength="6"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder="At least 6 characters"
                />
              </label>
            )}
            {isVerify && (
              <label>
                Six digit code
                <input
                  name="otp"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength="6"
                  placeholder="000000"
                />
              </label>
            )}
            <button className="auth-submit" disabled={busy}>
              {busy
                ? "One moment…"
                : isRegister
                  ? role === "seller"
                    ? "Create seller account"
                    : "Create account"
                  : isVerify
                    ? "Verify email"
                    : "Sign in"}
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="auth-switch">
            {mode === "login" ? (
              <>
                <span>New around here?</span>
                <button
                  onClick={() => {
                    onRoleChange("user");
                    onModeChange("register");
                  }}
                >
                  Create an account
                </button>
                <span className="auth-switch-divider">or</span>
                <button
                  onClick={() => {
                    onRoleChange("seller");
                    onModeChange("register");
                  }}
                >
                  Sell with us
                </button>
              </>
            ) : mode === "register" ? (
              <>
                <span>Already have an account?</span>
                <button onClick={() => onModeChange("login")}>Sign in</button>
              </>
            ) : (
              <>
                <button onClick={() => onModeChange("login")}>Back to sign in</button>
                <button onClick={() => onResend(formRef.current?.elements.email.value)}>
                  Send another code
                </button>
              </>
            )}
          </div>
          <p className="auth-privacy">
            By continuing, you agree to ShopNest’s terms and privacy policy.
          </p>
        </div>
      </section>
    </div>
  );
}
