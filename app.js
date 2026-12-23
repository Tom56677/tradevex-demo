const STORAGE_KEY = "tradevex-demo-v1";
const DEMO_ADMIN = { email: "admin@tradevex.demo", password: "Admin123!" };
const DEMO_CUSTOMER = { email: "demo@tradevex.demo", password: "Demo123!" };

const initialState = {
  users: [
    { id: "c-1001", name: "Olivia Chen", email: "olivia.chen@example.test", password: "Demo123!", status: "pending", joined: "2025-02-18", balance: 0, deposits: [] },
    { id: "c-1002", name: "Marcus Reed", email: "marcus.reed@example.test", password: "Demo123!", status: "pending", joined: "2025-02-17", balance: 0, deposits: [] },
    { id: "c-1003", name: "Demo Customer", email: "demo@tradevex.demo", password: "Demo123!", status: "approved", joined: "2025-02-12", balance: 24850.75, deposits: [
      { id: "D-0481", asset: "BTC", amount: "0.125 BTC", value: 12450, date: "Feb 16, 2025", status: "completed" },
      { id: "D-0439", asset: "USDT", amount: "7,500 USDT", value: 7500, date: "Feb 10, 2025", status: "completed" },
      { id: "D-0402", asset: "ETH", amount: "1.82 ETH", value: 4900.75, date: "Feb 04, 2025", status: "completed" }
    ] }
  ],
  session: null,
  activeNav: "overview"
};
let state = loadState();
let authMode = "login";
let authRole = "customer";

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(initialState);
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.users)) throw new Error("Stored demo data is invalid.");
    return { ...structuredClone(initialState), ...parsed };
  } catch (error) {
    console.error("Could not load TRADEVEX demo data.", error);
    return structuredClone(initialState);
  }
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (error) { console.error("Could not save TRADEVEX demo data.", error); toast("Changes could not be saved in this browser.", true); }
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
function currentUser() {
  if (state.session?.role === "admin" && state.session.userId === "admin") {
    return { id: "admin", name: "TRADEVEX Admin", email: DEMO_ADMIN.email, role: "admin", status: "approved" };
  }
  return state.users.find(user => user.id === state.session?.userId) || null;
}
function initials(name) { return name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase(); }
function money(value) { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(value); }
function toast(message, error = false) {
  const region = document.getElementById("toast-region");
  const item = document.createElement("div");
  item.className = `toast${error ? " error" : ""}`;
  item.textContent = message;
  region.append(item);
  window.setTimeout(() => item.remove(), 3500);
}
function statusLabel(status) {
  const labels = { approved: "Approved", pending: "Pending review", rejected: "Rejected", completed: "Completed" };
  return `<span class="status status-${status}">${labels[status] || escapeHTML(status)}</span>`;
}
function drawShell() {
  const user = currentUser();
  const admin = user?.role === "admin";
  const active = state.activeNav;
  const navGroups = admin
    ? [
      { label: "Workspace", items: [["overview", "◫", "Overview"], ["registrations", "♧", "Registrations", state.users.filter(item => item.status === "pending").length], ["accounts", "▤", "Customer accounts"]] },
      { label: "Preferences", items: [["settings", "⚙", "Settings"]] }
    ]
    : user ? [
      { label: "Workspace", items: [["overview", "◫", "Overview"], ["assets", "◈", "My assets"], ["deposits", "↙", "Deposit history"]] },
      { label: "Preferences", items: [["settings", "⚙", "Settings"]] }
    ] : [
      { label: "Get started", items: [["welcome", "⌂", "Welcome"]] }
    ];
  document.getElementById("sidebar-content").innerHTML = navGroups.map(group =>
    `<div class="nav-label">${group.label}</div><nav class="nav-list" aria-label="${group.label}">` +
    group.items.map(([id, icon, label, badge]) => `<button class="nav-item${active === id ? " active" : ""}" onclick="navigate('${id}')"><span class="nav-icon">${icon}</span>${label}${badge ? `<span class="nav-badge">${badge}</span>` : ""}</button>`).join("") +
    `</nav>`
  ).join("");
  document.getElementById("topbar-user").innerHTML = user
    ? `<div class="avatar">${initials(user.name)}</div><div class="user-meta"><strong>${escapeHTML(user.name)}</strong><span>${admin ? "Administrator" : "Customer"}</span></div>`
    : `<div class="user-meta"><strong>Guest</strong><span>Not signed in</span></div>`;
  const crumb = user ? (user.role === "admin" ? "Admin" : "Customer") : "Welcome";
  document.getElementById("breadcrumbs").innerHTML = `<span>TRADEVEX</span><span class="crumb-slash">/</span><strong>${crumb}</strong>`;
}
function render() {
  drawShell();
  const user = currentUser();
  if (!user) return renderAuth();
  if (user.status === "pending" || user.status === "rejected") return renderAccountState(user);
  if (user.role === "admin") return renderAdmin();
  return renderCustomer(user);
}
function navigate(id) {
  state.activeNav = id;
  saveState();
  render();
  document.getElementById("sidebar").classList.remove("open");
}
function toggleMenu() { document.getElementById("sidebar").classList.toggle("open"); }
function showAuth(role = "customer", mode = "login") {
  state.session = null;
  state.activeNav = "welcome";
  authRole = role;
  authMode = mode;
  saveState();
  render();
}
function authTabs() {
  if (authRole === "admin") return "";
  return `<div class="auth-switch"><button class="auth-tab${authMode === "login" ? " active" : ""}" onclick="setAuthMode('login')">Sign in</button><button class="auth-tab${authMode === "register" ? " active" : ""}" onclick="setAuthMode('register')">Create account</button></div>`;
}
function setAuthMode(mode) { authMode = mode; renderAuth(); }
function renderAuth() {
  const register = authMode === "register" && authRole === "customer";
  const title = authRole === "admin" ? "Administrator sign in" : register ? "Create your account" : "Welcome back";
  const subtitle = authRole === "admin" ? "Private access for TRADEVEX administrators." : register ? "Register to request access to the TRADEVEX demo." : "Sign in to your digital asset dashboard.";
  document.getElementById("view").innerHTML = `
    <div class="auth-wrap"><div class="auth-grid">
      <section class="auth-promo">
        <div class="promo-kicker">A clearer view of digital assets</div>
        <h1>Digital assets,<br /><em>made clear.</em></h1>
        <p>Explore a thoughtfully designed account experience with BTC, ETH and USDT — in a safe, simulated environment.</p>
        <div class="promo-coins">
          <div class="promo-coin"><span class="coin-symbol coin-btc">₿</span><div><strong>Bitcoin</strong><span>BTC</span></div><span class="coin-note">Digital gold</span></div>
          <div class="promo-coin"><span class="coin-symbol coin-eth">◆</span><div><strong>Ethereum</strong><span>ETH</span></div><span class="coin-note">Smart contracts</span></div>
          <div class="promo-coin"><span class="coin-symbol coin-usdt">₮</span><div><strong>Tether</strong><span>USDT</span></div><span class="coin-note">Stablecoin</span></div>
        </div>
      </section>
      <section class="auth-form-panel">
        ${authTabs()}
        <h2 class="form-title">${title}</h2><p class="form-hint">${subtitle}</p>
        <div class="auth-error" id="auth-error" role="alert"></div>
        <form onsubmit="submitAuth(event)">
          ${register ? `<div class="field"><label for="auth-name">Full name</label><input id="auth-name" name="name" autocomplete="name" placeholder="Your name" required maxlength="80" /></div>` : ""}
          <div class="field"><label for="auth-email">Email address</label><input id="auth-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="254" /></div>
          <div class="field"><label for="auth-password">Password</label><div class="password-wrap"><input id="auth-password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" placeholder="${register ? "At least 8 characters" : "Enter your password"}" required ${register ? 'minlength="8"' : ""} maxlength="128" /><button class="show-password" type="button" onclick="togglePassword()" aria-label="Show password">Show</button></div></div>
          ${!register ? `<div class="form-row"><label class="check-label"><input type="checkbox" /> Remember me</label><span class="text-link" onclick="toast('Password recovery is not available in this demo.')">Forgot password?</span></div>` : `<div class="form-row"><label class="check-label"><input type="checkbox" required /> I agree this is a demo account</label></div>`}
          <button class="button button-primary full-width" type="submit">${register ? "Request account access" : "Sign in"} <span>→</span></button>
        </form>
        ${authRole === "admin" ? `<div class="demo-credentials"><strong>Admin demo access</strong><br />admin@tradevex.demo &nbsp;·&nbsp; Admin123!</div>` : `<div class="demo-credentials"><strong>Approved demo customer</strong><br />demo@tradevex.demo &nbsp;·&nbsp; Demo123!</div>`}
        <p class="form-footnote">Prototype only. Never use a real password or submit financial information.</p>
        <p class="form-footnote">${authRole === "admin" ? `<span class="text-link" onclick="showAuth('customer')">← Customer sign in</span>` : `<span class="text-link" onclick="showAuth('admin')">Administrator access</span>`}</p>
      </section>
    </div></div>`;
}
function togglePassword() {
  const input = document.getElementById("auth-password");
  const button = document.querySelector(".show-password");
  input.type = input.type === "password" ? "text" : "password";
  button.textContent = input.type === "password" ? "Show" : "Hide";
}
function submitAuth(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const email = String(data.get("email")).trim().toLowerCase();
  const password = String(data.get("password"));
  const fail = message => {
    const box = document.getElementById("auth-error");
    box.textContent = message;
    box.classList.add("visible");
  };
  if (authRole === "admin") {
    if (email !== DEMO_ADMIN.email || password !== DEMO_ADMIN.password) return fail("The administrator email or password is incorrect.");
    state.session = { userId: "admin", role: "admin" };
    state.activeNav = "overview";
    saveState(); render(); return;
  }
  if (authMode === "register") {
    const name = String(data.get("name")).trim();
    if (name.length < 2) return fail("Please enter your full name.");
    if (state.users.some(user => user.email.toLowerCase() === email)) return fail("An account with this email already exists.");
    state.users.push({ id: `c-${Date.now()}`, name, email, password, status: "pending", joined: new Date().toISOString().slice(0, 10), balance: 0, deposits: [] });
    state.session = { userId: state.users.at(-1).id, role: "customer" };
    state.activeNav = "overview";
    saveState(); render(); return;
  }
  const customer = state.users.find(user => user.email.toLowerCase() === email && user.password === password);
  if (!customer) return fail("We couldn't find an account with those sign-in details.");
  if (customer.status === "rejected") return fail("This registration was not approved. Please contact the demo administrator.");
  state.session = { userId: customer.id, role: "customer" };
  state.activeNav = "overview";
  saveState(); render();
}
function renderAccountState(user) {
  const pending = user.status === "pending";
  document.getElementById("view").innerHTML = `<div class="auth-wrap"><section class="panel" style="width:min(560px,100%);padding:30px;text-align:center">
    <div class="stat-icon" style="width:44px;height:44px;margin:0 auto 17px;font-size:20px">${pending ? "◷" : "!"}</div>
    <div class="eyebrow">${pending ? "Registration received" : "Registration update"}</div>
    <h1 style="font-size:24px">${pending ? "Your account is under review" : "Account request not approved"}</h1>
    <p class="page-subtitle" style="max-width:390px;margin:0 auto 20px">${pending ? `Thanks, ${escapeHTML(user.name)}. An administrator needs to approve your account before you can access the customer dashboard.` : "Your request was not approved. You can contact the demo administrator for more information."}</p>
    <div class="notice" style="text-align:left"><span class="notice-icon">ⓘ</span><span><strong>Prototype notice</strong><br />This is a local demo. No real account or financial assets are created.</span></div>
    <button class="button" onclick="signOut()">Sign out</button>
  </section></div>`;
}
function signOut() {
  state.session = null;
  state.activeNav = "welcome";
  authRole = "customer";
  authMode = "login";
  saveState();
  render();
}
function renderCustomer(user) {
  const views = { overview: () => customerOverview(user), assets: () => customerAssets(user), deposits: () => customerDeposits(user), settings: () => settingsView(user) };
  const page = views[state.activeNav] || views.overview;
  document.getElementById("view").innerHTML = page();
}
function customerOverview(user) {
  const depositCount = user.deposits.length;
  return `<div class="page-heading"><div><div class="eyebrow">Customer dashboard</div><h1>Good ${greeting()}, ${escapeHTML(user.name.split(" ")[0])}</h1><p class="page-subtitle">Here’s a snapshot of your demo portfolio.</p></div><button class="button" onclick="navigate('deposits')">View deposit history <span>→</span></button></div>
    <div class="notice"><span class="notice-icon">ⓘ</span><span><strong>Demo portfolio</strong> — all balances, prices and transactions shown here are simulated for this prototype.</span></div>
    <div class="stats-grid">
      ${statCard("Total demo balance", money(user.balance), "Across 3 supported assets", "◈")}
      ${statCard("Deposits", String(depositCount).padStart(2, "0"), "Simulated transactions", "↙")}
      ${statCard("Account status", "Active", "Approved customer account", "✓")}
      ${statCard("Portfolio change", "+2.84%", "Simulated · last 30 days", "↗", "positive")}
    </div>
    <div class="dashboard-grid">
      <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Portfolio performance</h2><p class="panel-description">Illustrative demo valuation</p></div><select class="period-select" aria-label="Chart period"><option>Last 30 days</option><option>Last 7 days</option><option>All time</option></select></div><div class="chart-wrap">${chartSVG()}</div></section>
      <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Your assets</h2><p class="panel-description">Demo balances by asset</p></div><button class="text-link" style="border:0;background:none;font-size:10px" onclick="navigate('assets')">See all →</button></div><div class="panel-body">${assetsHTML(user)}</div></section>
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Recent deposits</h2><p class="panel-description">Your latest simulated activity</p></div><button class="text-link" style="border:0;background:none;font-size:10px" onclick="navigate('deposits')">View all →</button></div>${depositTable(user.deposits.slice(0, 3))}</section>`;
}
function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
}
function statCard(label, value, foot, icon, style = "") {
  return `<div class="stat-card"><div class="stat-label">${label}<span class="stat-icon">${icon}</span></div><div class="stat-value ${style}">${value}</div><div class="stat-foot">${foot}</div></div>`;
}
function chartSVG() {
  return `<svg viewBox="0 0 620 210" role="img" aria-label="Illustrative portfolio performance chart">
    <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4285ff" stop-opacity=".24"/><stop offset="1" stop-color="#4285ff" stop-opacity="0"/></linearGradient></defs>
    <line class="chart-grid-line" x1="43" y1="20" x2="610" y2="20"/><line class="chart-grid-line" x1="43" y1="62" x2="610" y2="62"/><line class="chart-grid-line" x1="43" y1="104" x2="610" y2="104"/><line class="chart-grid-line" x1="43" y1="146" x2="610" y2="146"/>
    <text class="chart-label" x="3" y="23">$26k</text><text class="chart-label" x="3" y="65">$25k</text><text class="chart-label" x="3" y="107">$24k</text><text class="chart-label" x="3" y="149">$23k</text>
    <text class="chart-label" x="45" y="174">Jan 20</text><text class="chart-label" x="175" y="174">Jan 27</text><text class="chart-label" x="309" y="174">Feb 03</text><text class="chart-label" x="443" y="174">Feb 10</text><text class="chart-label" x="570" y="174">Feb 17</text>
    <path class="chart-area" d="M43 126 C67 120 76 129 96 114 S127 104 146 110 S177 95 194 101 S222 82 245 94 S273 76 291 87 S321 71 343 78 S370 92 390 71 S420 82 439 62 S468 76 488 58 S517 66 537 43 S568 55 589 34 S600 38 610 28 L610 150 L43 150Z"/>
    <path class="chart-line" d="M43 126 C67 120 76 129 96 114 S127 104 146 110 S177 95 194 101 S222 82 245 94 S273 76 291 87 S321 71 343 78 S370 92 390 71 S420 82 439 62 S468 76 488 58 S517 66 537 43 S568 55 589 34 S600 38 610 28"/>
    <line class="chart-marker" x1="537" y1="43" x2="537" y2="150"/><circle class="chart-dot" cx="537" cy="43" r="4"/>
  </svg>`;
}
function assetsHTML(user) {
  const hasBalance = user.balance > 0;
  return `<div class="asset-list">
    ${assetRow("coin-btc", "₿", "Bitcoin", "BTC", hasBalance ? "0.125 BTC" : "0.000 BTC", hasBalance ? "$12,450.00" : "$0.00", "+3.24%")}
    ${assetRow("coin-eth", "◆", "Ethereum", "ETH", hasBalance ? "1.82 ETH" : "0.000 ETH", hasBalance ? "$4,900.75" : "$0.00", "+1.82%")}
    ${assetRow("coin-usdt", "₮", "Tether", "USDT", hasBalance ? "7,500 USDT" : "0.00 USDT", hasBalance ? "$7,500.00" : "$0.00", "0.01%")}
  </div>`;
}
function assetRow(cls, symbol, name, ticker, quantity, value, change) {
  return `<div class="asset-row"><span class="coin-symbol ${cls}">${symbol}</span><div class="asset-details"><strong>${name}</strong><span>${ticker}</span></div><div class="asset-amount"><strong>${value}</strong><span>${quantity}</span></div><span class="asset-change">${change}</span></div>`;
}
function depositTable(deposits) {
  if (!deposits.length) return `<div class="empty-state"><strong>No deposits yet</strong>Simulated deposit activity will appear here.</div>`;
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Transaction</th><th>Asset</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead><tbody>${deposits.map(deposit => `<tr><td>${escapeHTML(deposit.id)}<span class="table-sub">Demo transaction</span></td><td>${escapeHTML(deposit.asset)}</td><td>${escapeHTML(deposit.amount)}<span class="table-sub">${money(deposit.value)} estimated</span></td><td>${escapeHTML(deposit.date)}</td><td>${statusLabel(deposit.status)}</td></tr>`).join("")}</tbody></table></div>`;
}
function customerAssets(user) {
  return `<div class="page-heading"><div><div class="eyebrow">Portfolio</div><h1>My assets</h1><p class="page-subtitle">A simulated breakdown of your demo account.</p></div></div>
    <div class="notice"><span class="notice-icon">ⓘ</span><span>Prices and holdings are illustrative only. No trades, transfers or real assets are available.</span></div>
    <div class="account-summary"><div class="mini-stat"><span>Total demo value</span><strong>${money(user.balance)}</strong></div><div class="mini-stat"><span>Supported assets</span><strong>03</strong></div><div class="mini-stat"><span>Portfolio change</span><strong class="positive">+2.84%</strong></div></div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Asset allocation</h2><p class="panel-description">Simulated balances and indicative value</p></div></div><div class="panel-body">${assetsHTML(user)}</div></section>`;
}
function customerDeposits(user) {
  return `<div class="page-heading"><div><div class="eyebrow">Activity</div><h1>Deposit history</h1><p class="page-subtitle">Review your simulated demo deposit activity.</p></div></div>
    <div class="notice"><span class="notice-icon">ⓘ</span><span><strong>Simulation only</strong> — deposits shown here were not sent on a blockchain and do not represent real funds.</span></div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">All deposits</h2><p class="panel-description">Most recent activity first</p></div><span class="filter-count">${user.deposits.length} transactions</span></div>${depositTable(user.deposits)}</section>`;
}
function settingsView(user) {
  return `<div class="page-heading"><div><div class="eyebrow">Preferences</div><h1>Settings</h1><p class="page-subtitle">Your demo account and session details.</p></div></div>
    <div class="settings-grid"><section class="panel"><div class="panel-header"><h2 class="panel-title">Account information</h2></div><div class="panel-body">
      <div class="setting-row"><div><strong>Full name</strong><span>${escapeHTML(user.name)}</span></div><span class="demo-tag">Demo</span></div>
      <div class="setting-row"><div><strong>Email address</strong><span>${escapeHTML(user.email)}</span></div><span class="demo-tag">Demo</span></div>
      <div class="setting-row"><div><strong>Account status</strong><span>Customer account</span></div>${statusLabel(user.status)}</div>
    </div></section><section class="panel"><div class="panel-header"><h2 class="panel-title">Prototype information</h2></div><div class="panel-body">
      <div class="setting-row"><div><strong>Environment</strong><span>Local browser demo</span></div><span class="demo-tag">Prototype</span></div>
      <div class="setting-row"><div><strong>Financial services</strong><span>No real funds or transactions</span></div><span class="demo-tag">Disabled</span></div>
      <div class="setting-row"><div><strong>Session</strong><span>Sign out of this browser</span></div><button class="button button-small" onclick="signOut()">Sign out</button></div>
    </div></section></div>`;
}
function renderAdmin() {
  const views = { overview: adminOverview, registrations: adminRegistrations, accounts: adminAccounts, settings: () => settingsView({ name: "TRADEVEX Admin", email: DEMO_ADMIN.email, status: "approved" }) };
  document.getElementById("view").innerHTML = (views[state.activeNav] || adminOverview)();
}
function adminOverview() {
  const pending = state.users.filter(user => user.status === "pending");
  const approved = state.users.filter(user => user.status === "approved");
  const rejected = state.users.filter(user => user.status === "rejected");
  const totalDemo = state.users.reduce((total, user) => total + (user.status === "approved" ? user.balance : 0), 0);
  return `<div class="page-heading"><div><div class="eyebrow">Administrator workspace</div><h1>Good ${greeting()}, Admin</h1><p class="page-subtitle">Manage demo registrations and customer accounts.</p></div><button class="button button-primary" onclick="navigate('registrations')">Review registrations <span>→</span></button></div>
    <div class="notice"><span class="notice-icon">ⓘ</span><span><strong>Administrator demo</strong> — customer approvals are stored in this browser only. This prototype does not have secure server-side access control.</span></div>
    <div class="stats-grid">
      ${statCard("Total customers", String(state.users.length).padStart(2, "0"), "All registrations", "♧")}
      ${statCard("Awaiting review", String(pending.length).padStart(2, "0"), "Requires administrator action", "◷")}
      ${statCard("Approved accounts", String(approved.length).padStart(2, "0"), "Active demo accounts", "✓")}
      ${statCard("Demo balances", money(totalDemo), "Simulated customer value", "◈")}
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Recent registrations${pending.length ? `<span class="pending-count">${pending.length} pending</span>` : ""}</h2><p class="panel-description">Review new customer access requests</p></div><button class="text-link" style="border:0;background:none;font-size:10px" onclick="navigate('registrations')">View all →</button></div>${registrationsTable(state.users.slice().sort((a,b) => b.joined.localeCompare(a.joined)).slice(0,5), true)}</section>
    <div style="height:15px"></div>
    <div class="account-summary"><div class="mini-stat"><span>Registered users</span><strong>${state.users.length}</strong></div><div class="mini-stat"><span>Rejected requests</span><strong>${rejected.length}</strong></div><div class="mini-stat"><span>Account policy</span><strong style="font-family:var(--font);font-size:12px">Approval required</strong></div></div>`;
}
function registrationsTable(users, compact = false) {
  if (!users.length) return `<div class="empty-state"><strong>All caught up</strong>No registrations to display.</div>`;
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Customer</th><th>Registration date</th><th>Status</th>${compact ? "<th>Action</th>" : "<th>Account</th>"}</tr></thead><tbody>${users.map(user => `<tr><td>${escapeHTML(user.name)}<span class="table-sub">${escapeHTML(user.email)}</span></td><td>${escapeHTML(user.joined)}</td><td>${statusLabel(user.status)}</td><td>${user.status === "pending" ? `<div class="table-actions"><button class="button button-primary button-small" onclick="updateCustomer('${user.id}','approved')">Approve</button><button class="button button-danger button-small" onclick="updateCustomer('${user.id}','rejected')">Reject</button></div>` : `<button class="button button-small" onclick="navigate('accounts')">View account</button>`}</td></tr>`).join("")}</tbody></table></div>`;
}
function adminRegistrations() {
  const pending = state.users.filter(user => user.status === "pending");
  const rest = state.users.filter(user => user.status !== "pending");
  return `<div class="page-heading"><div><div class="eyebrow">Account access</div><h1>Registrations ${pending.length ? `<span class="pending-count">${pending.length} pending</span>` : ""}</h1><p class="page-subtitle">Approve or reject customer requests before dashboard access.</p></div></div>
    <div class="notice"><span class="notice-icon">ⓘ</span><span>Approving an account enables demo dashboard access. This action only changes local prototype data.</span></div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Awaiting review</h2><p class="panel-description">${pending.length} registration${pending.length === 1 ? "" : "s"} need a decision</p></div></div>${registrationsTable(pending)}</section>
    <div style="height:15px"></div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Previous decisions</h2><p class="panel-description">Approved and rejected requests</p></div></div>${registrationsTable(rest)}</section>`;
}
function adminAccounts() {
  const customers = state.users.filter(user => user.status === "approved");
  return `<div class="page-heading"><div><div class="eyebrow">Customer management</div><h1>Customer accounts</h1><p class="page-subtitle">View approved demo customer profiles and balances.</p></div></div>
    <div class="notice"><span class="notice-icon">ⓘ</span><span>Balances and deposit information are simulated. No financial or identity verification data is collected.</span></div>
    <div class="account-summary"><div class="mini-stat"><span>Approved customers</span><strong>${customers.length}</strong></div><div class="mini-stat"><span>Total demo balance</span><strong>${money(customers.reduce((sum,user) => sum + user.balance, 0))}</strong></div><div class="mini-stat"><span>Supported assets</span><strong>BTC · ETH · USDT</strong></div></div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Approved customers</h2><p class="panel-description">Customer account overview</p></div></div>
      ${customers.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Customer</th><th>Joined</th><th>Demo balance</th><th>Deposits</th><th>Status</th></tr></thead><tbody>${customers.map(user => `<tr><td>${escapeHTML(user.name)}<span class="table-sub">${escapeHTML(user.email)}</span></td><td>${escapeHTML(user.joined)}</td><td>${money(user.balance)}</td><td>${user.deposits.length} demo</td><td>${statusLabel(user.status)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state"><strong>No approved accounts</strong>Approve a registration to see a customer account here.</div>`}
    </section>`;
}
function updateCustomer(id, status) {
  const customer = state.users.find(user => user.id === id);
  if (!customer || customer.status !== "pending") return toast("This registration is no longer awaiting review.", true);
  customer.status = status;
  saveState();
  render();
  toast(`${customer.name}'s account was ${status}.`);
}

if (state.session?.role === "admin" && state.session.userId === "admin") {
  drawShell();
}
render();
