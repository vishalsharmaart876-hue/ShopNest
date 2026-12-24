import { useEffect, useState } from "react";
import AuthDialog from "./components/AuthDialog.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import SiteHeader from "./components/SiteHeader.jsx";
import { apiRequest } from "./lib/api.js";
import { fallbackProductImage, formatMoney } from "./lib/formatters.js";
import "./styles/global.css";

const fallbackBrokenImage = (event) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = fallbackProductImage;
};
const cartStorageKey = (userId) => `shopnest-cart:${userId || "guest"}`;
const readSavedCart = (userId) => {
  try {
    return JSON.parse(localStorage.getItem(cartStorageKey(userId)) || "[]");
  } catch {
    return [];
  }
};

function App() {
  // Shared app state
  const [products, setProducts] = useState([]);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [saleProducts, setSaleProducts] = useState([]);
  const [newProducts, setNewProducts] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    JSON.parse(localStorage.getItem("shopnest-recently-viewed") || "[]"),
  );
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("shopnest-user") || "null"),
  );
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [catalogReload, setCatalogReload] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [categories, setCategories] = useState(["All"]);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("shopnest-theme") || "day",
  );
  const [notice, setNotice] = useState("");
  const [view, setView] = useState("home");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [cart, setCart] = useState(() => readSavedCart(user?._id));
  const [authOpen, setAuthOpen] = useState(false);
  const [logoEntry, setLogoEntry] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authRole, setAuthRole] = useState("user");
  const [authBusy, setAuthBusy] = useState(false);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [adminOrders, setAdminOrders] = useState([]);
  const [adminProducts, setAdminProducts] = useState([]);
  const [sellerProducts, setSellerProducts] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [address, setAddress] = useState({
    fullName: "",
    Street: "",
    city: "",
    postalCode: "",
    country: "India",
  });
  const [adminFormOpen, setAdminFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Data loading and persistence
  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "24",
        search,
        sort: sortBy,
      });
      if (category !== "All") params.set("category", category);
      const result = await apiRequest(`/products?${params.toString()}`);
      setProducts(result.items || []);
      setTotalProducts(result.total || 0);
      setPageCount(result.pages || 1);
      setCategories(["All", ...(result.categories || [])]);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (view !== "discover") return undefined;
    const timer = setTimeout(loadProducts, search ? 240 : 0);
    return () => clearTimeout(timer);
  }, [page, search, category, sortBy, view, catalogReload]);
  useEffect(() => {
    Promise.all([
      apiRequest("/products?sort=top-rated&limit=12"),
      apiRequest("/products?sale=true&sort=top-rated&limit=12"),
      apiRequest("/products?sort=newest&limit=6"),
    ])
      .then(([trending, sales, newest]) => {
        setTrendingProducts(trending.items || []);
        setSaleProducts(sales.items || []);
        setNewProducts(newest.items || []);
      })
      .catch(() => {
        setTrendingProducts([]);
        setSaleProducts([]);
        setNewProducts([]);
      });
  }, []);
  useEffect(() => {
    localStorage.setItem("shopnest-recently-viewed", JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("shopnest-theme", theme);
  }, [theme]);
  useEffect(() => {
    localStorage.removeItem("shopnest-cart");
    localStorage.setItem(cartStorageKey(user?._id), JSON.stringify(cart));
  }, [cart, user?._id]);
  useEffect(() => {
    if (user) localStorage.setItem("shopnest-user", JSON.stringify(user));
    else localStorage.removeItem("shopnest-user");
  }, [user]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 4200);
    return () => clearTimeout(timer);
  }, [notice]);

  // Server-side paging, filtering, and sorting keep large catalogs responsive.
  const shownProducts = products;
  const featuredOffer = saleProducts[0];
  const featuredDiscount = featuredOffer?.mrp > featuredOffer?.price
    ? Math.round((1 - featuredOffer.price / featuredOffer.mrp) * 100)
    : 0;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Customer, seller, and admin actions
  const addToCart = (product, amount = 1) => {
    if (!product.stock) return setNotice("This item is currently out of stock.");
    setCart((current) => {
      const found = current.find((item) => item._id === product._id);
      if (found && found.quantity + amount > product.stock) {
        setNotice("You have reached the available stock.");
        return current;
      }
      return found
        ? current.map((item) =>
            item._id === product._id
              ? { ...item, quantity: item.quantity + amount }
              : item,
          )
        : [...current, { ...product, quantity: Math.min(amount, product.stock) }];
    });
    setNotice(`${product.name} added to your bag.`);
  };
  const setQuantity = (id, quantity) =>
    setCart((current) =>
      quantity <= 0
        ? current.filter((item) => item._id !== id)
        : current.map((item) =>
            item._id === id
              ? { ...item, quantity: Math.min(quantity, item.stock) }
              : item,
          ),
    );

  const openProduct = async (product) => {
    setSelectedProduct(product);
    setDetailQuantity(1);
    setRecentlyViewed((current) => [
      product,
      ...current.filter((item) => item._id !== product._id),
    ].slice(0, 12));
    setRelatedProducts([]);
    try {
      setRelatedProducts(await apiRequest(`/products/${product._id}/similar`));
    } catch {
      setRelatedProducts([]);
    }
  };

  const openAuth = (mode = "login", role = "user") => {
    setAuthMode(mode);
    setAuthRole(role);
    setAuthOpen(true);
  };
  const logout = () => {
    setCart(readSavedCart(null));
    setUser(null);
    setView("home");
    setOrders([]);
    setNotice("You have signed out.");
  };

  const handleAuth = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    setAuthBusy(true);
    try {
      if (authMode === "register") {
        body.role = authRole;
        await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify(body),
        });
        setNotice("Verification code sent. Check your email, then enter the code.");
        setAuthMode("verify");
      } else if (authMode === "verify") {
        await apiRequest("/auth/verify-email", {
          method: "POST",
          body: JSON.stringify(body),
        });
        setNotice("Email verified. You can now sign in.");
        setAuthMode("login");
      } else {
        const account = await apiRequest("/auth/login", {
          method: "POST",
          body: JSON.stringify(body),
        });
        setCart(readSavedCart(account._id));
        setUser(account);
        setAuthOpen(false);
        setView("home");
        setSearch("");
        setLogoEntry(true);
        window.setTimeout(() => setLogoEntry(false), 2100);
        setNotice(`Welcome back, ${account.name}.`);
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const resendOtp = async (email) => {
    try {
      await apiRequest("/auth/resend-verification-otp", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setNotice("A new code has been sent.");
    } catch (error) {
      setNotice(error.message);
    }
  };

  const showOrders = async () => {
    if (!user) return openAuth();
    try {
      setOrders(await apiRequest("/orders/myorders", {}, user.token));
      setView("orders");
      setCartOpen(false);
    } catch (error) {
      setNotice(error.message);
    }
  };

  const showAdmin = async () => {
    if (!user) return openAuth();
    try {
      const [nextStats, nextOrders, nextProducts] = await Promise.all([
        apiRequest("/analytics", {}, user.token),
        apiRequest("/orders", {}, user.token),
        apiRequest("/products/admin/all", {}, user.token),
      ]);
      setStats(nextStats);
      setAdminOrders(nextOrders);
      setAdminProducts(nextProducts);
      setView("admin");
    } catch (error) {
      setNotice(error.message);
    }
  };

  const showSeller = async () => {
    if (!user) return openAuth("register", "seller");
    try {
      if (user.role === "user") {
        await apiRequest("/auth/become-seller", { method: "POST" }, user.token);
        setUser({ ...user, role: "seller" });
        setNotice("Seller account enabled. Add your first product listing.");
      }
      if (user.role === "admin")
        return setNotice("Open the admin dashboard to manage the store.");
      setSellerProducts(await apiRequest("/products/mine", {}, user.token));
      setView("seller");
    } catch (error) {
      setNotice(error.message);
    }
  };

  const submitProduct = async (event) => {
    event.preventDefault();
    if (!user) return openAuth();
    const form = new FormData(event.currentTarget);
    setAuthBusy(true);
    try {
      const url = editingProduct ? `/products/${editingProduct._id}` : "/products";
      await apiRequest(
        url,
        { method: editingProduct ? "PUT" : "POST", body: form },
        user.token,
      );
      setAdminFormOpen(false);
      setEditingProduct(null);
      await loadProducts();
      if (user.role === "seller") {
        setSellerProducts(await apiRequest("/products/mine", {}, user.token));
        setView("seller");
        setNotice(
          editingProduct
            ? "Changes submitted for review."
            : "Listing sent to the store team for review.",
        );
      } else {
        await showAdmin();
        setNotice(editingProduct ? "Product updated." : "Product added to the store.");
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const deleteProduct = async (product) => {
    if (!user) return openAuth();
    try {
      await apiRequest(`/products/${product._id}`, { method: "DELETE" }, user.token);
      await loadProducts();
      if (user.role === "seller") {
        setSellerProducts(await apiRequest("/products/mine", {}, user.token));
        setView("seller");
      } else await showAdmin();
      setNotice("Product removed.");
    } catch (error) {
      setNotice(error.message);
    }
  };

  const reviewListing = async (product, status) => {
    try {
      await apiRequest(
        `/products/${product._id}/review`,
        { method: "PUT", body: JSON.stringify({ status }) },
        user.token,
      );
      await loadProducts();
      await showAdmin();
      setNotice(
        status === "active"
          ? "Listing approved and now visible in the shop."
          : "Listing rejected.",
      );
    } catch (error) {
      setNotice(error.message);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await apiRequest(
        `/orders/${id}/status`,
        { method: "PUT", body: JSON.stringify({ status }) },
        user.token,
      );
      await showAdmin();
      setNotice("Order status updated.");
    } catch (error) {
      setNotice(error.message);
    }
  };

  const pay = async (event) => {
    event.preventDefault();
    if (!user) {
      setCheckoutOpen(false);
      return openAuth();
    }
    try {
      const RazorpayCheckout =
        window.Razorpay ||
        (await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve(window.Razorpay);
          script.onerror = () =>
            reject(
              new Error("Could not load the payment window. Check your connection."),
            );
          document.body.appendChild(script);
        }));
      const paymentOrder = await apiRequest(
        "/payment/order",
        {
          method: "POST",
          body: JSON.stringify({
            products: cart.map((item) => ({
              product: item._id,
              quantity: item.quantity,
            })),
            address,
          }),
        },
        user.token,
      );
      const payment = new RazorpayCheckout({
        key: paymentOrder.keyId,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: "ShopNest",
        description: "Your order",
        order_id: paymentOrder.id,
        prefill: { name: user.name, email: user.email },
        theme: { color: "#bd704d" },
        handler: async (response) => {
          try {
            await apiRequest(
              "/payment/verify",
              { method: "POST", body: JSON.stringify(response) },
              user.token,
            );
            setCart([]);
            setCheckoutOpen(false);
            setCartOpen(false);
            setNotice("Payment successful. Your order is confirmed!");
            await showOrders();
          } catch (error) {
            setNotice(error.message);
          }
        },
      });
      payment.on("payment.failed", (response) =>
        setNotice(response.error?.description || "Payment failed. Please try again."),
      );
      payment.open();
    } catch (error) {
      setNotice(error.message);
    }
  };

  return (
    <>
      {/* Global navigation */}
      <SiteHeader
        view={view}
        user={user}
        theme={theme}
        search={search}
        cartCount={cartCount}
        onView={setView}
        onDiscover={() => {
          setSearch("");
          setCategory("All");
          setPage(1);
          setSortBy("featured");
          setLoading(true);
          setCatalogReload((current) => current + 1);
          setView("discover");
        }}
        onSearch={(value) => {
          setSearch(value);
          setCategory("All");
          setPage(1);
          setLoading(true);
          setView("discover");
        }}
        onThemeToggle={() =>
          setTheme((current) => (current === "day" ? "night" : "day"))
        }
        onOrders={showOrders}
        onSeller={showSeller}
        onAdmin={showAdmin}
        onSignIn={() => openAuth()}
        onSignOut={logout}
        onCart={() => setCartOpen(true)}
      />
      {logoEntry && (
        <div className="login-entry-overlay" aria-hidden="true">
          <div className="login-entry-glow" />
          <img className="login-entry-logo" src="/shopnest-logo.svg" alt="" />
        </div>
      )}

      {/* Storefront and product catalog */}
      {view === "home" && (
        <main className="home-dashboard">
          <section className="home-welcome">
            <button className="spotlight-offer" onClick={() => featuredOffer && openProduct(featuredOffer)} disabled={!featuredOffer}>
              {featuredOffer ? (
                <>
                  <img src={featuredOffer.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" />
                  <span className="spotlight-scrim" />
                  <span className="spotlight-offer-copy">
                    <small>✦ TRENDING OFFER</small>
                    <strong>{featuredDiscount ? `Save ${featuredDiscount}% today` : "Popular deal today"}</strong>
                    <span>{featuredOffer.name}</span>
                    <b>{formatMoney(featuredOffer.price)} <del>{formatMoney(featuredOffer.mrp)}</del></b>
                    <i>View offer ↗</i>
                  </span>
                </>
              ) : (
                <span className="spotlight-loading">Finding today’s trending offer…</span>
              )}
            </button>
            <div className="spotlight-new">
              <div className="spotlight-new-heading">
                <div><small>JUST ADDED</small><h2>New products</h2></div>
                <button onClick={() => { setSearch(""); setCategory("All"); setSortBy("newest"); setPage(1); setView("discover"); }}>See all ↗</button>
              </div>
              {newProducts.slice(0, 3).map((product) => (
                <button className="spotlight-new-item" key={product._id} onClick={() => openProduct(product)}>
                  <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" />
                  <span><strong>{product.name}</strong><small>{formatMoney(product.price)}</small></span>
                  <i>↗</i>
                </button>
              ))}
              {!newProducts.length && <p className="spotlight-loading">Loading new arrivals…</p>}
            </div>
          </section>

          <section className="home-section">
            <div className="home-section-heading">
              <div><span className="tiny-label">PICK UP WHERE YOU LEFT OFF</span><h2>Recently viewed</h2></div>
              {recentlyViewed.length > 0 && <span>{recentlyViewed.length} products</span>}
            </div>
            {recentlyViewed.length ? (
              <div className="home-product-row">
                {recentlyViewed.slice(0, 6).map((product) => (
                  <button className="home-product-card" key={product._id} onClick={() => openProduct(product)}>
                    <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" loading="lazy" />
                    <span>{product.name}</span>
                    <strong>{formatMoney(product.price)}</strong>
                  </button>
                ))}
              </div>
            ) : (
              <div className="home-empty-recent">Products you open will appear here for an easy return.</div>
            )}
          </section>

          <section className="home-section offers-section">
            <div className="home-section-heading">
              <div><span className="tiny-label">GOOD FINDS, BETTER PRICES</span><h2>Discount details</h2></div>
              <button className="text-button" onClick={() => setView("discover")}>Shop all offers ↗</button>
            </div>
            <div className="home-product-row">
              {saleProducts.slice(0, 6).map((product) => {
                const mrp = Number(product.mrp || 0);
                const discount = mrp > product.price ? Math.round((1 - product.price / mrp) * 100) : 0;
                return (
                  <button className="home-product-card offer-product-card" key={product._id} onClick={() => openProduct(product)}>
                    <div className="home-product-image">
                      <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" loading="lazy" />
                      <span>{discount ? `${discount}% OFF` : "TODAY’S PICK"}</span>
                    </div>
                    <span>{product.name}</span>
                    <strong>{formatMoney(product.price)} {discount > 0 && <del>{formatMoney(mrp)}</del>}</strong>
                    <small>{discount ? `You save ${formatMoney(mrp - product.price)}` : "A popular pick from our catalog"}</small>
                  </button>
                );
              })}
              {!saleProducts.length && <div className="home-empty-recent">No discounted products are listed right now. Check back for new offers.</div>}
            </div>
          </section>

          <section className="home-section trending-section">
            <div className="home-section-heading">
              <div><span className="tiny-label">SHOPPERS’ FAVOURITES</span><h2>Trending sale</h2></div>
              <button className="text-button" onClick={() => setView("discover")}>Discover more ↗</button>
            </div>
            <div className="home-product-row">
              {trendingProducts.slice(6, 12).map((product) => (
                <button className="home-product-card" key={product._id} onClick={() => openProduct(product)}>
                  <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" loading="lazy" />
                  <span>{product.name}</span>
                  <strong>{formatMoney(product.price)}</strong>
                  <small>★ {Number(product.ratings || 0).toFixed(1)} shopper rating</small>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {view === "discover" && (
        <main>
          {!search.trim() && (
            <>
          <section className="hero-shell">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="eyebrow-line" />
                THE EVERYDAY EDITION
              </div>
              <h1>
                Good things,
                <br />
                <em>well chosen.</em>
              </h1>
              <p>
                Considered essentials for slower mornings, brighter rooms, and
                everything in between.
              </p>
              <a className="primary-button" href="#collection">
                Explore the collection <span>↘</span>
              </a>
              <div className="hero-social">
                <div className="avatar-stack">
                  <span>J</span>
                  <span>M</span>
                  <span>A</span>
                </div>
                <span>
                  Loved by <b>2,400+</b> thoughtful shoppers
                </span>
              </div>
            </div>
            <div className="hero-visual">
              <img
                src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1300&q=88"
                alt="Carefully curated objects for a calm everyday"
              />
              <div className="hero-stamp">
                <span>Small finds.</span>
                <strong>Big joy.</strong>
                <i>✳</i>
              </div>
              <div className="hero-image-caption">
                <span>01 — THE DAILY RITUAL</span>
                <span>Curated with care</span>
              </div>
            </div>
            <div className="hero-side-note">
              LESS, BUT
              <br />
              LOVELIER <span>✳</span>
            </div>
          </section>
          <section className="value-strip">
            <div>
              <span>✳</span> Objects with intention
            </div>
            <div>
              <span>↗</span> Made for real life
            </div>
            <div>
              <span>♡</span> A little joy, daily
            </div>
            <p>GOOD TASTE, NO GUESSWORK</p>
          </section>
            </>
          )}
          <section className="collection section-wrap" id="collection">
            <div className="section-top">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" />A FEW GOOD THINGS
                </div>
                {search.trim() && (
                  <h2>
                    Results for <em>“{search.trim()}”</em>
                  </h2>
                )}
                <p className="section-subtitle">
                  {search.trim()
                    ? `${totalProducts.toLocaleString()} matching products`
                    : "Useful, beautiful, and just a little bit special."}
                </p>
              </div>
              <div className="collection-tools">
                <span className="result-count">
                  {totalProducts.toLocaleString()} items to explore
                </span>
                <label className="sort-picker">
                  Sort by{" "}
                  <select
                    aria-label="Sort products"
                    value={sortBy}
                    onChange={(event) => {
                      setSortBy(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="featured">Featured</option>
                    <option value="top-rated">Top rated</option>
                    <option value="price-low">Price: low to high</option>
                    <option value="price-high">Price: high to low</option>
                    <option value="newest">Newest</option>
                  </select>
                </label>
              </div>
            </div>
            {!search.trim() && <div className="category-bar" aria-label="Product categories">
              {categories.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={
                    category === item ? "category-chip selected" : "category-chip"
                  }
                  onClick={() => {
                    setCategory(item);
                    setPage(1);
                  }}
                >
                  {item === "All" ? "Everything" : item}
                </button>
              ))}
            </div>}
            {loading ? (
              <div className="loading-grid">
                {[1, 2, 3, 4].map((item) => (
                  <div className="skeleton" key={item} />
                ))}
              </div>
            ) : shownProducts.length ? (
              <div className="product-grid">
                {shownProducts.map((product, index) => (
                  <article className="product-card" key={product._id}>
                    <div className={`product-photo photo-tone-${index % 4}`}>
                      <img
                        src={product.imageUrls || fallbackProductImage}
                        onError={fallbackBrokenImage}
                        alt={product.name}
                        loading="lazy"
                      />
                      <span className="product-category">{product.category}</span>
                      <button
                        className="quick-view"
                        onClick={() => {
                          openProduct(product);
                        }}
                      >
                        View details ↗
                      </button>
                      <button
                        className="quick-add"
                        onClick={() => addToCart(product)}
                        disabled={!product.stock}
                      >
                        {product.stock ? "＋ Add to bag" : "Sold out"}
                      </button>
                    </div>
                    <div className="product-details">
                      <div>
                        <h3>
                          <button
                            className="product-title"
                            onClick={() => {
                              openProduct(product);
                            }}
                          >
                            {product.name}
                          </button>
                        </h3>
                        <p>
                          <span className="product-rating">
                            ★ {Number(product.ratings || 0).toFixed(1)}
                          </span>
                          <span className="stock-label">
                            {product.stock
                              ? `${product.stock} ready to ship`
                              : "Currently unavailable"}
                          </span>
                        </p>
                      </div>
                      <strong>{formatMoney(product.price)}</strong>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-products">
                <span>✳</span>
                <h3>
                  {search
                    ? "No finds for that search."
                    : "The shelves are being arranged."}
                </h3>
                <p>
                  {search
                    ? "Try another name or clear your search."
                    : "Come back soon for the first collection."}
                </p>
                {search && (
                  <button className="text-button" onClick={() => setSearch("")}>
                    Clear search
                  </button>
                )}
              </div>
            )}
            {!loading && pageCount > 1 && (
              <nav className="catalog-pagination" aria-label="Product pages">
                <button disabled={page === 1} onClick={() => setPage((value) => value - 1)}>← Previous</button>
                <span>Page {page} of {pageCount}</span>
                <button disabled={page === pageCount} onClick={() => setPage((value) => value + 1)}>Next →</button>
              </nav>
            )}
          </section>
          {!search.trim() && <section className="newsletter">
            <div className="newsletter-spark">✳</div>
            <div>
              <div className="eyebrow">A NOTE FROM OUR SHELF</div>
              <h2>
                Good finds, <em>occasionally.</em>
              </h2>
              <p>New arrivals and little things we think you’ll love.</p>
            </div>
            <a className="newsletter-link" href="#collection">
              See what’s new <span>↗</span>
            </a>
          </section>}
        </main>
      )}

      {/* Customer order history */}
      {view === "orders" && (
        <main className="page-wrap">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            YOUR SHOPNEST ACCOUNT
          </div>
          <h1 className="page-title">
            Your <em>orders.</em>
          </h1>
          <p className="page-lead">A little history of the good things on their way.</p>
          {orders.length ? (
            <div className="orders-list">
              {orders.map((order) => (
                <article className="order-card" key={order._id}>
                  <div className="order-card-head">
                    <div>
                      <span className="tiny-label">ORDER PLACED</span>
                      <p>{new Date(order.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <span className="tiny-label">TOTAL</span>
                      <p>{formatMoney(order.totalAmount)}</p>
                    </div>
                    <span className={`status-pill status-${order.status}`}>
                      {order.status}
                    </span>
                    <span className="order-number">
                      #{order._id.slice(-7).toUpperCase()}
                    </span>
                  </div>
                  <div className="order-items">
                    {order.products?.map((line) => (
                      <div className="order-item" key={line._id || line.product}>
                        <span>
                          {line.product?.name || "ShopNest item"}{" "}
                          <small>× {line.quantity}</small>
                        </span>
                        <strong>{formatMoney(line.price * line.quantity)}</strong>
                      </div>
                    ))}
                  </div>
                  <p className="shipping-line">
                    Delivering to {order.address?.fullName}, {order.address?.city}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-products">
              <span>♡</span>
              <h3>Your next favorite is out there.</h3>
              <p>No orders yet. Your future self says go on, have a look.</p>
              <button className="primary-button" onClick={() => setView("home")}>
                Explore the collection ↘
              </button>
            </div>
          )}
        </main>
      )}

      {/* Seller workspace */}
      {view === "seller" && (
        <main className="page-wrap seller-page">
          <div className="admin-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                SELLER STUDIO
              </div>
              <h1 className="page-title">
                Your little <em>shop.</em>
              </h1>
              <p className="page-lead">
                Welcome, {user?.name}. Add a listing and the ShopNest team will review
                it.
              </p>
            </div>
            <button
              className="primary-button"
              onClick={() => {
                setEditingProduct(null);
                setAdminFormOpen(true);
              }}
            >
              ＋ List a product
            </button>
          </div>
          <div className="stats-grid">
            <div className="stat-card">
              <span>Your listings</span>
              <strong>{sellerProducts.length}</strong>
              <small>ALL PRODUCTS</small>
            </div>
            <div className="stat-card">
              <span>Live in shop</span>
              <strong>
                {sellerProducts.filter((item) => item.status === "active").length}
              </strong>
              <small>APPROVED</small>
            </div>
            <div className="stat-card">
              <span>Under review</span>
              <strong>
                {sellerProducts.filter((item) => item.status === "pending").length}
              </strong>
              <small>WAITING FOR REVIEW</small>
            </div>
            <div className="stat-card">
              <span>Needs changes</span>
              <strong>
                {sellerProducts.filter((item) => item.status === "rejected").length}
              </strong>
              <small>CHECK REVIEW NOTE</small>
            </div>
          </div>
          <section className="admin-panel seller-listings">
            <div className="panel-heading">
              <div>
                <span className="tiny-label">YOUR CATALOG</span>
                <h2>Product listings</h2>
              </div>
              <span>{sellerProducts.length} products</span>
            </div>
            {sellerProducts.length ? (
              sellerProducts.map((product) => (
                <article className="seller-listing" key={product._id}>
                  <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" />
                  <div className="admin-product-info">
                    <strong>{product.name}</strong>
                    <span>
                      {product.category} · {product.stock} in stock ·{" "}
                      {formatMoney(product.price)}
                    </span>
                    {product.reviewNote && (
                      <small className="review-note">
                        Review note: {product.reviewNote}
                      </small>
                    )}
                  </div>
                  <span className={`status-pill status-${product.status}`}>
                    {product.status}
                  </span>
                  <button
                    className="icon-action"
                    onClick={() => {
                      setEditingProduct(product);
                      setAdminFormOpen(true);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="icon-action danger"
                    onClick={() => deleteProduct(product)}
                  >
                    Delete
                  </button>
                </article>
              ))
            ) : (
              <div className="seller-empty">
                <span>✳</span>
                <h3>Your first listing starts here.</h3>
                <p>
                  Add a product with its details and photo. Once reviewed, it can appear
                  in the shop.
                </p>
                <button
                  className="primary-button"
                  onClick={() => {
                    setEditingProduct(null);
                    setAdminFormOpen(true);
                  }}
                >
                  Create a listing ↗
                </button>
              </div>
            )}
          </section>
        </main>
      )}

      {/* Admin workspace and seller moderation */}
      {view === "admin" && (
        <main className="page-wrap admin-page">
          <div className="admin-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                YOUR LITTLE CORNER OF THE INTERNET
              </div>
              <h1 className="page-title">
                Store <em>overview.</em>
              </h1>
            </div>
            <button
              className="primary-button"
              onClick={() => {
                setEditingProduct(null);
                setAdminFormOpen(true);
              }}
            >
              ＋ Add a product
            </button>
          </div>
          <div className="stats-grid">
            {[
              ["Revenue so far", formatMoney(stats?.totalRevenue)],
              ["Orders", stats?.totalOrders ?? "—"],
              ["Products", stats?.totalProducts ?? "—"],
              ["Customers", stats?.totalUsers ?? "—"],
            ].map(([label, value]) => (
              <div className="stat-card" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
                <small>SHOPNEST · ALL TIME</small>
              </div>
            ))}
          </div>
          <div className="admin-columns">
            <section className="admin-panel">
              <div className="panel-heading">
                <div>
                  <span className="tiny-label">YOUR SHELF</span>
                  <h2>Products</h2>
                </div>
                <span>{products.length} items</span>
              </div>
              {products.map((product) => (
                <div className="admin-product" key={product._id}>
                  <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" />
                  <div className="admin-product-info">
                    <strong>{product.name}</strong>
                    <span>
                      {product.category} · {product.stock} in stock
                    </span>
                  </div>
                  <b>{formatMoney(product.price)}</b>
                  <button
                    className="icon-action"
                    onClick={() => {
                      setEditingProduct(product);
                      setAdminFormOpen(true);
                    }}
                    aria-label={`Edit ${product.name}`}
                  >
                    Edit
                  </button>
                  <button
                    className="icon-action danger"
                    onClick={() => deleteProduct(product)}
                    aria-label={`Delete ${product.name}`}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </section>
            <section className="admin-panel">
              <div className="panel-heading">
                <div>
                  <span className="tiny-label">PACKING & POST</span>
                  <h2>Recent orders</h2>
                </div>
                <span>{adminOrders.length} total</span>
              </div>
              {adminOrders.length ? (
                adminOrders.slice(0, 9).map((order) => (
                  <div className="admin-order" key={order._id}>
                    <div>
                      <strong>{order.address?.fullName || "Customer"}</strong>
                      <span>
                        {order.products?.length || 0} items ·{" "}
                        {formatMoney(order.totalAmount)}
                      </span>
                    </div>
                    <select
                      aria-label="Update order status"
                      value={order.status}
                      onChange={(event) => updateStatus(order._id, event.target.value)}
                    >
                      <option>pending</option>
                      <option>shipped</option>
                      <option>delivered</option>
                    </select>
                  </div>
                ))
              ) : (
                <p className="muted">No orders yet.</p>
              )}
            </section>
          </div>
          <section className="admin-panel approval-panel">
            <div className="panel-heading">
              <div>
                <span className="tiny-label">SELLER SUBMISSIONS</span>
                <h2>Listings to review</h2>
              </div>
              <span>
                {adminProducts.filter((item) => item.status === "pending").length}{" "}
                pending
              </span>
            </div>
            {adminProducts.filter((item) => item.status === "pending").length ? (
              adminProducts
                .filter((item) => item.status === "pending")
                .map((product) => (
                  <article className="seller-listing" key={product._id}>
                    <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" />
                    <div className="admin-product-info">
                      <strong>{product.name}</strong>
                      <span>
                        {product.seller?.name || "Seller"} · {product.category} ·{" "}
                        {formatMoney(product.price)}
                      </span>
                    </div>
                    <button
                      className="icon-action approve-action"
                      onClick={() => reviewListing(product, "active")}
                    >
                      Approve
                    </button>
                    <button
                      className="icon-action danger"
                      onClick={() => reviewListing(product, "rejected")}
                    >
                      Reject
                    </button>
                  </article>
                ))
            ) : (
              <p className="muted">No seller listings waiting for review.</p>
            )}
          </section>
        </main>
      )}

      <SiteFooter onHome={() => setView("home")} />

      {/* Shared dialogs and feedback */}
      {notice && (
        <div className="toast" role="status">
          <span>✳</span>
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss notification">
            ×
          </button>
        </div>
      )}
      {/* Product detail dialog */}
      {selectedProduct && (
        <div
          className="overlay detail-overlay"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setSelectedProduct(null)
          }
        >
          <section
            className="product-detail-modal"
            aria-label={`${selectedProduct.name} product details`}
          >
            <button
              className="close-button detail-close"
              onClick={() => setSelectedProduct(null)}
              aria-label="Close product details"
            >
              ×
            </button>
            <div className="detail-media">
              <div className="detail-image">
                <img
                  src={selectedProduct.imageUrls || fallbackProductImage}
                  onError={fallbackBrokenImage}
                  alt={selectedProduct.name}
                />
              </div>
              <div className="detail-photo-caption">
                <span>SHOPNEST / {selectedProduct.category.toUpperCase()}</span>
                <span>CURATED EVERYDAY</span>
              </div>
            </div>
            <div className="detail-copy">
              <div className="eyebrow">
                <span className="eyebrow-line" />A THOUGHTFUL FIND
              </div>
              <p className="detail-category">{selectedProduct.category}</p>
              <h2>{selectedProduct.name}</h2>
              <div className="detail-rating">
                <span>★ {Number(selectedProduct.ratings || 0).toFixed(1)}</span>
                <small>ShopNest product rating</small>
              </div>
              <div className="detail-price">{formatMoney(selectedProduct.price)}</div>
              <p className="detail-description">{selectedProduct.description}</p>
              <div className="detail-availability">
                <span
                  className={
                    selectedProduct.stock
                      ? "availability-dot in-stock"
                      : "availability-dot"
                  }
                />
                {selectedProduct.stock
                  ? `${selectedProduct.stock} available to ship`
                  : "Currently out of stock"}
              </div>
              <div className="detail-buy-row">
                <div className="detail-quantity">
                  <button
                    onClick={() =>
                      setDetailQuantity((quantity) => Math.max(1, quantity - 1))
                    }
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span>{detailQuantity}</span>
                  <button
                    onClick={() =>
                      setDetailQuantity((quantity) =>
                        Math.min(selectedProduct.stock || 1, quantity + 1),
                      )
                    }
                    aria-label="Increase quantity"
                  >
                    ＋
                  </button>
                </div>
                <button
                  className="primary-button detail-add"
                  disabled={!selectedProduct.stock}
                  onClick={() => {
                    addToCart(selectedProduct, detailQuantity);
                    setSelectedProduct(null);
                    setCartOpen(true);
                  }}
                >
                  Add to bag <span>↗</span>
                </button>
              </div>
              <div className="detail-trust">
                <span>◇ Secure checkout</span>
                <span>↗ Carefully packed</span>
              </div>
              <details className="detail-disclosure" open>
                <summary>
                  Product details <span>−</span>
                </summary>
                <p>{selectedProduct.description}</p>
                <div className="detail-spec">
                  <span>Category</span>
                  <strong>{selectedProduct.category}</strong>
                </div>
                <div className="detail-spec">
                  <span>Availability</span>
                  <strong>{selectedProduct.stock ? "In stock" : "Sold out"}</strong>
                </div>
              </details>
            </div>
            {relatedProducts.length > 0 && (
              <section className="related-products" aria-label="Similar products">
                <div className="related-heading">
                  <div>
                    <span className="tiny-label">MORE TO DISCOVER</span>
                    <h3>Similar finds</h3>
                  </div>
                  <span>Scroll to explore →</span>
                </div>
                <div className="related-track">
                  {relatedProducts.map((product) => (
                    <button className="related-card" key={product._id} onClick={() => openProduct(product)}>
                      <img src={product.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" loading="lazy" />
                      <span>{product.name}</span>
                      <strong>{formatMoney(product.price)}</strong>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </section>
        </div>
      )}
      {cartOpen && (
        <div
          className="overlay"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setCartOpen(false)
          }
        >
          <aside className="side-drawer">
            <div className="drawer-head">
              <div>
                <span className="tiny-label">THE GOOD STUFF</span>
                <h2>
                  Your bag <em>({cartCount})</em>
                </h2>
              </div>
              <button className="close-button" onClick={() => setCartOpen(false)}>
                ×
              </button>
            </div>
            {cart.length ? (
              <>
                <div className="cart-lines">
                  {cart.map((item) => (
                    <article className="cart-line" key={item._id}>
                      <img src={item.imageUrls || fallbackProductImage} onError={fallbackBrokenImage} alt="" />
                      <div className="cart-line-main">
                        <strong>{item.name}</strong>
                        <span>{formatMoney(item.price)}</span>
                        <div className="quantity-control">
                          <button
                            onClick={() => setQuantity(item._id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() => setQuantity(item._id, item.quantity + 1)}
                            aria-label="Increase quantity"
                          >
                            ＋
                          </button>
                        </div>
                      </div>
                      <button
                        className="remove-link"
                        onClick={() => setQuantity(item._id, 0)}
                      >
                        Remove
                      </button>
                    </article>
                  ))}
                </div>
                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <strong>{formatMoney(cartTotal)}</strong>
                  </div>
                  <small>Shipping is calculated at checkout.</small>
                  <button
                    className="primary-button full-button"
                    onClick={() => {
                      if (!user) {
                        setCartOpen(false);
                        return openAuth();
                      }
                      setAddress((old) => ({ ...old, fullName: user.name }));
                      setCheckoutOpen(true);
                    }}
                  >
                    Continue to checkout <span>↗</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="drawer-empty">
                <span>♡</span>
                <h3>Your bag is taking a breather.</h3>
                <p>Let’s find it something lovely.</p>
                <button
                  className="primary-button"
                  onClick={() => {
                    setCartOpen(false);
                    setView("home");
                  }}
                >
                  Browse the collection ↘
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {authOpen && (
        <AuthDialog
          mode={authMode}
          role={authRole}
          busy={authBusy}
          onClose={() => setAuthOpen(false)}
          onModeChange={setAuthMode}
          onRoleChange={setAuthRole}
          onSubmit={handleAuth}
          onResend={resendOtp}
        />
      )}

      {checkoutOpen && (
        <div
          className="overlay modal-overlay"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setCheckoutOpen(false)
          }
        >
          <section className="modal-card checkout-modal">
            <button
              className="close-button modal-close"
              onClick={() => setCheckoutOpen(false)}
            >
              ×
            </button>
            <div className="eyebrow modal-eyebrow">ALMOST YOURS</div>
            <h2>
              Where should we <em>send it?</em>
            </h2>
            <p className="modal-intro">
              Your bag total is <strong>{formatMoney(cartTotal)}</strong>. Add a
              delivery address to continue to secure payment.
            </p>
            <form className="form-stack" onSubmit={pay}>
              <label>
                Full name
                <input
                  required
                  value={address.fullName}
                  onChange={(event) =>
                    setAddress({ ...address, fullName: event.target.value })
                  }
                />
              </label>
              <label>
                Street address
                <input
                  required
                  value={address.Street}
                  onChange={(event) =>
                    setAddress({ ...address, Street: event.target.value })
                  }
                />
              </label>
              <div className="form-row">
                <label>
                  City
                  <input
                    required
                    value={address.city}
                    onChange={(event) =>
                      setAddress({ ...address, city: event.target.value })
                    }
                  />
                </label>
                <label>
                  Postal code
                  <input
                    required
                    value={address.postalCode}
                    onChange={(event) =>
                      setAddress({ ...address, postalCode: event.target.value })
                    }
                  />
                </label>
              </div>
              <label>
                Country
                <input
                  required
                  value={address.country}
                  onChange={(event) =>
                    setAddress({ ...address, country: event.target.value })
                  }
                />
              </label>
              <button className="primary-button full-button">
                Continue to secure payment ↗
              </button>
            </form>
            <p className="secure-note">Secure checkout powered by Razorpay</p>
          </section>
        </div>
      )}

      {adminFormOpen && (
        <div
          className="overlay modal-overlay"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setAdminFormOpen(false)
          }
        >
          <section className="modal-card admin-modal">
            <button
              className="close-button modal-close"
              onClick={() => setAdminFormOpen(false)}
            >
              ×
            </button>
            <div className="eyebrow modal-eyebrow">
              {editingProduct
                ? "A LITTLE REFRESH"
                : user?.role === "seller"
                  ? "YOUR NEXT LISTING"
                  : "NEW ON THE SHELF"}
            </div>
            <h2>
              {editingProduct ? (
                <>
                  Edit the <em>details.</em>
                </>
              ) : user?.role === "seller" ? (
                <>
                  List a <em>product.</em>
                </>
              ) : (
                <>
                  Add a <em>good thing.</em>
                </>
              )}
            </h2>
            <form className="form-stack" onSubmit={submitProduct}>
              <label>
                Product name
                <input name="name" required defaultValue={editingProduct?.name} />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  required
                  defaultValue={editingProduct?.description}
                  rows="3"
                />
              </label>
              <div className="form-row">
                <label>
                  Price (₹)
                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    defaultValue={editingProduct?.price}
                  />
                </label>
                <label>
                  Stock
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    required
                    defaultValue={editingProduct?.stock}
                  />
                </label>
              </div>
              <label>
                Category
                <input
                  name="category"
                  required
                  defaultValue={editingProduct?.category}
                />
              </label>
              <label>
                Product photo{" "}
                {editingProduct && <small>(leave blank to keep current image)</small>}
                <input
                  name="image"
                  type="file"
                  accept="image/*"
                  required={!editingProduct}
                />
              </label>
              <button className="primary-button full-button" disabled={authBusy}>
                {authBusy
                  ? "Saving…"
                  : user?.role === "seller"
                    ? "Submit for review ↗"
                    : editingProduct
                      ? "Save changes ↗"
                      : "Add to the shelf ↗"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

export default App;

