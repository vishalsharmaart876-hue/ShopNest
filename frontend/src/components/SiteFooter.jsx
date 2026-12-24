export default function SiteFooter({ onHome }) {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <button className="brand footer-brand" onClick={onHome}>
          <img className="brand-logo" src="/shopnest-logo.svg" alt="" />
          <span>
            shopnest<span className="brand-dot">.</span>
          </span>
        </button>
        <p>
          Keep the things that make
          <br />
          ordinary days feel lovely.
        </p>
        <a href="#collection">Find your favorite ↗</a>
      </div>
      <div className="footer-bottom">
        <span>© 2026 ShopNest. Made for everyday.</span>
        <span>GOOD THINGS, WELL CHOSEN.</span>
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          BACK TO TOP ↑
        </button>
      </div>
    </footer>
  );
}
