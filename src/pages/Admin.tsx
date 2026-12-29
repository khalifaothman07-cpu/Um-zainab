import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, formatBD, type Order } from "../lib/supabase";
import { BusinessAccounts, TradePricesEditor } from "../components/AdminExtras";
import { useNavigate } from "react-router";
import { isPreview } from "../lib/env";
import { sampleOrders } from "../data/adminSample";
import { customerWhatsAppLink } from "../lib/orderRef";

type OrderItemRow = {
  id: string;
  order_id: string;
  product_name: string;
  quantity: number;
  unit_price_bd: number;
  line_total_bd: number;
  selected_options: { group: string; label: string; price_delta_bd: number }[];
};

/** The confirmation your mom sends from Dessora's WhatsApp, filled in. */
function confirmationMessage(order: Order): string {
  const first = order.customer_name.trim().split(/\s+/)[0] || "there";
  const when = order.needed_by
    ? ` for ${new Date(`${order.needed_by}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`
    : "";
  const amount = order.quoted_amount_bd ?? order.total_bd;
  const pay =
    order.payment_method === "benefitpay"
      ? amount
        ? ` Please pay ${formatBD(amount)} by BenefitPay.`
        : " We'll send the total to pay by BenefitPay."
      : "";
  return (
    `Hi ${first}, this is Dessora. Your order ${order.order_ref ?? ""}`.trimEnd() +
    ` is confirmed${when}.${pay} Thank you!`
  );
}

const STATUS_LABELS: Record<Order["order_status"], string> = {
  new: "New",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const ORDER_STATUSES: Order["order_status"][] = ["new", "confirmed", "preparing", "ready", "delivered", "cancelled"];

export function Admin() {
  if (isPreview) {
    return (
      <main id="main-content" className="admin-page" data-no-translate dir="ltr" lang="en">
        <OrderDashboard />
      </main>
    );
  }
  return <LiveAdmin />;
}

function LiveAdmin() {
  const [session, setSession] = useState<Session | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoadingSession(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  if (loadingSession) {
    return (
      <main id="main-content" className="admin-page" data-no-translate dir="ltr" lang="en">
        <p>Loading…</p>
      </main>
    );
  }

  return (
    <main id="main-content" className="admin-page" data-no-translate dir="ltr" lang="en">
      {session ? <AdminGate /> : <LoginForm />}
    </main>
  );
}

// Customers can have accounts too, so being signed in isn't enough: only
// accounts on the admins list get in, and only after a second step with an
// authenticator app (2FA). The database enforces the same rule: is_admin()
// is only true once the sign-in has passed 2FA, so skipping this page gets
// nothing.
function AdminGate() {
  const [isAdminAccount, setIsAdminAccount] = useState<boolean | null>(null);
  const [level, setLevel] = useState<"aal1" | "aal2" | null>(null);

  async function checkLevel() {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    setLevel(data?.currentLevel === "aal2" ? "aal2" : "aal1");
  }

  useEffect(() => {
    supabase.rpc("is_admin_account").then(({ data, error }) => setIsAdminAccount(!error && data === true));
    void checkLevel();
  }, []);

  if (isAdminAccount === null || level === null) return <p>Loading…</p>;
  if (!isAdminAccount) {
    return (
      <div className="admin-login">
        <h1>Order dashboard</h1>
        <p>This account doesn't have access to the dashboard.</p>
        <button type="button" className="button button-primary" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </div>
    );
  }
  if (level !== "aal2") return <TwoStep onDone={() => void checkLevel()} />;
  return <OrderDashboard />;
}

/** Sets up 2FA the first time, then asks for the 6-digit code at each sign-in. */
function TwoStep({ onDone }: { onDone: () => void }) {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        setError(error.message);
        setReady(true);
        return;
      }
      const verified = data.totp.find((f) => f.status === "verified");
      if (verified) {
        setFactorId(verified.id);
        setReady(true);
        return;
      }
      // Clear any half-finished setup, then start a fresh one.
      for (const f of data.all.filter((f) => f.status !== "verified")) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const enrolled = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Dessora admin" });
      if (enrolled.error) setError(enrolled.error.message);
      else {
        setFactorId(enrolled.data.id);
        setSetup({ qr: enrolled.data.totp.qr_code, secret: enrolled.data.totp.secret });
      }
      setReady(true);
    })();
  }, []);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\s/g, "") });
    setBusy(false);
    if (error) setError("That code didn't work. Check the app and try the newest code.");
    else onDone();
  }

  if (!ready) return <p>Loading…</p>;
  return (
    <div className="admin-login">
      <p className="eyebrow">Dessora</p>
      <h1>{setup ? "Set up two-step sign-in" : "Enter your code"}</h1>
      {setup ? (
        <>
          <p>
            Open an authenticator app (Google Authenticator or Microsoft Authenticator), tap <strong>+</strong>, and
            scan this code. You only do this once.
          </p>
          <img
            className="admin-2fa-qr"
            src={setup.qr}
            alt="Code to scan with your authenticator app"
            width={200}
            height={200}
          />
          <p className="field-hint">
            Can't scan it? Type this key into the app instead: <code className="admin-2fa-secret">{setup.secret}</code>
          </p>
          <p>Then type the 6-digit code the app shows.</p>
        </>
      ) : (
        <p>Open your authenticator app and type the 6-digit code for Dessora.</p>
      )}
      <form onSubmit={verify} className="admin-login-form">
        <label>
          <span>6-digit code</span>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
        {error ? <p className="order-form-error">{error}</p> : null}
        <button type="submit" className="button button-primary" disabled={busy || !factorId}>
          {busy ? "Checking…" : "Continue"}
        </button>
        <button type="button" className="text-link" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </form>
    </div>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) setError(error.message);
  }

  return (
    <div className="admin-login">
      <p className="eyebrow">Dessora</p>
      <h1>Order dashboard</h1>
      <form onSubmit={handleSubmit} className="admin-login-form">
        <label>
          <span>Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          <span>Password</span>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error ? <p className="order-form-error">{error}</p> : null}
        <button type="submit" className="button button-primary" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

function OrderDashboard() {
  const [view, setView] = useState<"orders" | "businesses" | "prices">("orders");
  const [orders, setOrders] = useState<Order[]>(isPreview ? sampleOrders : []);
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, OrderItemRow[]>>({});
  const [loading, setLoading] = useState(!isPreview);
  const [filter, setFilter] = useState<"all" | Order["order_status"]>("all");

  async function loadOrders() {
    if (isPreview) {
      setOrders(sampleOrders);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (!error && data) setOrders(data as Order[]);

    const { data: itemsData, error: itemsError } = await supabase.from("order_items").select("*");
    if (!itemsError && itemsData) {
      const grouped: Record<string, OrderItemRow[]> = {};
      for (const item of itemsData as OrderItemRow[]) {
        grouped[item.order_id] = grouped[item.order_id] ? [...grouped[item.order_id], item] : [item];
      }
      setItemsByOrder(grouped);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadOrders();
    if (isPreview) return;
    const channel = supabase
      .channel("orders-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        loadOrders();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function updateOrder(id: string, patch: Partial<Order>) {
    setOrders((current) => current.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    if (isPreview) return;
    await supabase.from("orders").update(patch).eq("id", id);
  }

  const navigate = useNavigate();
  const visibleOrders = filter === "all" ? orders : orders.filter((o) => o.order_status === filter);

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <p className="eyebrow">Dessora</p>
          <h1>{view === "orders" ? "Orders" : view === "businesses" ? "Business accounts" : "Prices"}</h1>
        </div>
        <button
          type="button"
          className="text-link"
          onClick={() => (isPreview ? navigate("/") : void supabase.auth.signOut())}
        >
          {isPreview ? "Back to the site" : "Sign out"}
        </button>
      </div>

      {isPreview ? (
        <p className="admin-sample-note">
          Sample orders for the preview. The names and amounts are made up, and changes here aren't saved.
        </p>
      ) : null}

      <div className="admin-filter-row admin-views">
        <button className={view === "orders" ? "is-active" : ""} onClick={() => setView("orders")}>
          Orders
        </button>
        <button className={view === "businesses" ? "is-active" : ""} onClick={() => setView("businesses")}>
          Business accounts
        </button>
        <button className={view === "prices" ? "is-active" : ""} onClick={() => setView("prices")}>
          Prices
        </button>
      </div>

      {view === "businesses" ? <BusinessAccounts /> : null}
      {view === "prices" ? <TradePricesEditor /> : null}

      {view === "orders" ? (
        <>
          <div className="admin-filter-row">
            <button className={filter === "all" ? "is-active" : ""} onClick={() => setFilter("all")}>
              All ({orders.length})
            </button>
            {ORDER_STATUSES.map((status) => (
              <button key={status} className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>
                {STATUS_LABELS[status]} ({orders.filter((o) => o.order_status === status).length})
              </button>
            ))}
          </div>

          {loading ? (
            <p>Loading orders…</p>
          ) : visibleOrders.length === 0 ? (
            <p>No orders here yet.</p>
          ) : (
            <div className="admin-order-list">
              {visibleOrders.map((order) => (
                <article className="admin-order-card" key={order.id}>
                  <div className="admin-order-top">
                    <div>
                      <h3>{order.customer_name}</h3>
                      <p className="admin-order-meta">
                        {order.order_ref ? <strong className="admin-order-ref">{order.order_ref}</strong> : null}
                        {order.order_ref ? " · " : null}
                        {order.phone} ·{" "}
                        {new Date(order.created_at).toLocaleString("en-GB", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                      {(() => {
                        const href = customerWhatsAppLink(order.phone, confirmationMessage(order));
                        if (!href) return null;
                        const isNew = order.order_status === "new";
                        return (
                          <a
                            className={`button button-small admin-wa-button${isNew ? " is-primary" : ""}`}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            // One tap: marks the order confirmed and opens WhatsApp with the message ready.
                            onClick={() => {
                              if (isNew) void updateOrder(order.id, { order_status: "confirmed" });
                            }}
                          >
                            {isNew ? "Confirm on WhatsApp" : "Message on WhatsApp"} <span aria-hidden="true">↗</span>
                          </a>
                        );
                      })()}
                    </div>
                    <div className="admin-pills">
                      {order.account_type ? (
                        <span className={`admin-kind-pill kind-${order.account_type}`}>
                          {order.account_type === "business" ? "Business" : "Individual"}
                        </span>
                      ) : null}
                      <span className={`admin-status-pill status-${order.order_status}`}>
                        {STATUS_LABELS[order.order_status]}
                      </span>
                    </div>
                  </div>

                  <dl className="admin-order-details">
                    {itemsByOrder[order.id]?.length ? (
                      <div className="admin-order-items">
                        <dt>Items</dt>
                        <dd>
                          <ul>
                            {itemsByOrder[order.id].map((item) => (
                              <li key={item.id}>
                                {item.quantity}x {item.product_name}
                                {item.selected_options?.length
                                  ? ` (${item.selected_options.map((o) => o.label).join(", ")})`
                                  : ""}{" "}
                                — {formatBD(item.line_total_bd)}
                              </li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    ) : (
                      <div>
                        <dt>Items</dt>
                        <dd>{order.items_requested}</dd>
                      </div>
                    )}
                    {order.subtotal_bd != null ? (
                      <div>
                        <dt>Total</dt>
                        <dd>
                          {order.delivery_method === "pickup"
                            ? null
                            : `${formatBD(order.subtotal_bd)} + ${order.delivery_fee_bd ? `${formatBD(order.delivery_fee_bd)} delivery` : "free delivery"} = `}
                          <strong>{formatBD(order.total_bd ?? order.subtotal_bd)}</strong>
                        </dd>
                      </div>
                    ) : null}
                    {order.occasion ? (
                      <div>
                        <dt>Type</dt>
                        <dd>{order.occasion}</dd>
                      </div>
                    ) : null}
                    {order.needed_by ? (
                      <div>
                        <dt>Needed on</dt>
                        <dd>
                          {new Date(`${order.needed_by}T12:00:00`).toLocaleDateString("en-GB", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })}
                        </dd>
                      </div>
                    ) : null}
                    <div>
                      <dt>{order.delivery_method === "pickup" ? "Pickup" : "Delivery"}</dt>
                      <dd>
                        {order.delivery_method === "pickup"
                          ? "Collecting from us"
                          : order.delivery_address || "Address on WhatsApp"}
                      </dd>
                    </div>
                    {order.account_type !== "business" ? (
                      <div>
                        <dt>Payment</dt>
                        <dd>
                          {order.payment_method === "benefitpay" ? "BenefitPay" : "Cash"} ·{" "}
                          <span className={`payment-pill status-${order.payment_status}`}>
                            {order.payment_status === "confirmed" ? "Paid" : "Not paid yet"}
                          </span>
                        </dd>
                      </div>
                    ) : null}
                    {order.notes ? (
                      <div>
                        <dt>Notes</dt>
                        <dd>{order.notes}</dd>
                      </div>
                    ) : null}
                  </dl>

                  <div className="admin-order-actions">
                    <label>
                      <span>Status</span>
                      <select
                        value={order.order_status}
                        onChange={(e) =>
                          updateOrder(order.id, {
                            order_status: e.target.value as Order["order_status"],
                          })
                        }
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>Payment</span>
                      <select
                        value={order.payment_status}
                        onChange={(e) =>
                          updateOrder(order.id, {
                            payment_status: e.target.value as Order["payment_status"],
                          })
                        }
                      >
                        <option value="pending">Not paid yet</option>
                        <option value="confirmed">Paid</option>
                      </select>
                    </label>
                    {order.account_type === "business" ? (
                      <label>
                        <span>Quote (BD)</span>
                        <input
                          type="number"
                          step="0.001"
                          defaultValue={order.quoted_amount_bd ?? ""}
                          onBlur={(e) =>
                            updateOrder(order.id, {
                              quoted_amount_bd: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                        />
                      </label>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
