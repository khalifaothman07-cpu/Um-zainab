import { PasswordChecklist, passwordOk } from "../components/PasswordRules";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { businessTypes, signInOptions } from "../data/site";
import { useOrder } from "../lib/order";
import { useInquiry } from "../lib/inquiry";
import { useAudience, useMode, type Audience } from "../lib/audience";
import { useAuth, type CustomerProfile, type ProfileFields } from "../lib/auth";
import { supabase } from "../lib/supabase";

export function Account() {
  const { ready, available, session, recovering } = useAuth();

  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="section-shell">
          <p className="eyebrow">Your account</p>
          <h1>{session ? "Your details, saved." : "Order faster next time."}</h1>
          <p>
            {session
              ? "Keep these up to date and we'll fill them in for you on every order or inquiry."
              : "Sign in once and your name, phone and address are filled in for you on every order. Ordering as a guest still works too."}
          </p>
        </div>
      </section>

      <section className="section-shell section-pad account-layout">
        {!available ? (
          <div className="inquiry-success">
            <h3>Accounts work on the live site.</h3>
            <p>
              This is a preview, so signing in is switched off here. Everything else works as it will on umzainab.shop.
            </p>
          </div>
        ) : !ready ? (
          <p>Loading…</p>
        ) : recovering ? (
          <NewPasswordForm />
        ) : session ? (
          <SignedIn />
        ) : (
          <SignInOrUp />
        )}
      </section>
    </main>
  );
}

function SignInOrUp() {
  const { signIn, signUp, sendReset } = useAuth();
  const mode = useMode();
  const [tab, setTab] = useState<"in" | "up" | "reset">("in");
  const [accountType, setAccountType] = useState<Audience>(mode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    if (tab === "in") {
      setError(await signIn(email, password));
    } else if (tab === "reset") {
      const err = await sendReset(email);
      if (err) setError(err);
      else setNotice("If there's an account with that email, a reset link is on its way.");
    } else if (!passwordOk(password)) {
      setError("Your password doesn't meet all the rules yet.");
    } else {
      const fields: Partial<ProfileFields> = {
        account_type: accountType,
        full_name: name || null,
        phone: phone || null,
        email,
        business_name: accountType === "business" ? businessName || null : null,
      };
      const { error: err, needsConfirmation } = await signUp(email, password, fields);
      if (err) setError(err);
      else if (needsConfirmation) setNotice("Almost there. Open the link we've emailed you, then sign in here.");
    }
    setBusy(false);
  }

  return (
    <form className="inquiry-form account-form" onSubmit={submit}>
      <div className="audience-switch account-tabs" role="group" aria-label="Sign in or create an account">
        <button
          type="button"
          className={tab === "in" ? "is-on" : ""}
          aria-pressed={tab === "in"}
          onClick={() => setTab("in")}
        >
          Sign in
        </button>
        <button
          type="button"
          className={tab === "up" ? "is-on" : ""}
          aria-pressed={tab === "up"}
          onClick={() => setTab("up")}
        >
          Create account
        </button>
      </div>

      <div className="form-grid">
        {tab === "up" ? (
          <>
            <fieldset className="span-2 account-type">
              <legend>I'm ordering</legend>
              <div className="audience-switch">
                {(["individual", "business"] as const).map((v) => (
                  <button
                    type="button"
                    key={v}
                    className={accountType === v ? "is-on" : ""}
                    aria-pressed={accountType === v}
                    onClick={() => setAccountType(v)}
                  >
                    {v === "individual" ? "For me" : "For my business"}
                  </button>
                ))}
              </div>
            </fieldset>
            {accountType === "business" ? (
              <label className="span-2">
                <span>Business name</span>
                <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </label>
            ) : null}
            <label>
              <span>{accountType === "business" ? "Contact name" : "Your name"}</span>
              <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              <span>Phone / WhatsApp</span>
              <input
                type="tel"
                autoComplete="tel"
                placeholder="+973"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
          </>
        ) : null}
        <label className="span-2">
          <span>Email *</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {tab !== "reset" ? (
          <label className="span-2">
            <span>Password *</span>
            <input
              type="password"
              required
              minLength={tab === "up" ? 10 : undefined}
              autoComplete={tab === "up" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {tab === "up" ? <PasswordChecklist password={password} /> : null}
          </label>
        ) : null}
      </div>

      {error ? (
        <p className="order-form-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="account-notice" role="status">
          {notice}
        </p>
      ) : null}

      <div className="button-row account-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? "One moment…" : tab === "in" ? "Sign in" : tab === "up" ? "Create account" : "Send reset link"}
        </button>
        {tab === "in" ? (
          <button type="button" className="text-link" onClick={() => setTab("reset")}>
            Forgot your password?
          </button>
        ) : tab === "reset" ? (
          <button type="button" className="text-link" onClick={() => setTab("in")}>
            Back to sign in
          </button>
        ) : null}
      </div>
      {tab !== "reset" && (signInOptions.google || signInOptions.phone) ? <OtherSignIn /> : null}
      {tab === "up" ? (
        <p className="form-consent">
          By creating an account you agree to our <Link to="/policies">privacy, terms &amp; refund policy</Link>. You
          can ask us to delete your account at any time.
        </p>
      ) : null}
    </form>
  );
}

function SignedIn() {
  const { profile, saveProfile, signOut, session } = useAuth();
  const { setAudience } = useAudience();
  const [fields, setFields] = useState<Partial<CustomerProfile>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) setFields(profile);
  }, [profile]);

  // Admin accounts get a link to the order dashboard; customers never see it.
  const [isAdminAccount, setIsAdminAccount] = useState(false);
  useEffect(() => {
    supabase.rpc("is_admin_account").then(({ data, error }) => setIsAdminAccount(!error && data === true));
  }, []);

  const type: Audience = (fields.account_type as Audience) ?? "individual";
  const set = <K extends keyof CustomerProfile>(key: K, value: CustomerProfile[K]) => {
    setFields((f) => ({ ...f, [key]: value }));
    setStatus("idle");
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    const { id: _id, ...rest } = fields as CustomerProfile;
    const err = await saveProfile(rest);
    setError(err);
    setStatus(err ? "error" : "saved");
    if (!err) setAudience(type);
  }

  return (
    <>
      <form className="inquiry-form account-form" onSubmit={submit}>
        <p className="field-hint">Signed in as {session?.user.email}</p>
        {isAdminAccount ? (
          <p className="account-notice">
            <Link to="/admin">Open the order dashboard →</Link>
          </p>
        ) : null}
        <div className="form-grid">
          <fieldset className="span-2 account-type">
            <legend>I'm ordering</legend>
            <div className="audience-switch">
              {(["individual", "business"] as const).map((v) => (
                <button
                  type="button"
                  key={v}
                  className={type === v ? "is-on" : ""}
                  aria-pressed={type === v}
                  onClick={() => set("account_type", v)}
                >
                  {v === "individual" ? "For me" : "For my business"}
                </button>
              ))}
            </div>
          </fieldset>
          {type === "business" ? (
            <>
              <label>
                <span>Business name</span>
                <input value={fields.business_name ?? ""} onChange={(e) => set("business_name", e.target.value)} />
              </label>
              <label>
                <span>Business type</span>
                <select
                  value={fields.business_type ?? businessTypes[0]}
                  onChange={(e) => set("business_type", e.target.value)}
                >
                  {businessTypes.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </>
          ) : null}
          <label>
            <span>{type === "business" ? "Contact name" : "Your name"}</span>
            <input
              autoComplete="name"
              value={fields.full_name ?? ""}
              onChange={(e) => set("full_name", e.target.value)}
            />
          </label>
          <label>
            <span>Phone / WhatsApp</span>
            <input
              type="tel"
              autoComplete="tel"
              placeholder="+973"
              value={fields.phone ?? ""}
              onChange={(e) => set("phone", e.target.value)}
            />
          </label>
          {type === "business" ? (
            <label className="span-2">
              <span>Location / area</span>
              <input
                placeholder="e.g. Seef, Manama"
                value={fields.location ?? ""}
                onChange={(e) => set("location", e.target.value)}
              />
            </label>
          ) : (
            <>
              <label>
                <span>Usually</span>
                <select
                  value={fields.delivery_method ?? "pickup"}
                  onChange={(e) => set("delivery_method", e.target.value as "pickup" | "delivery")}
                >
                  <option value="pickup">Pickup</option>
                  <option value="delivery">Delivery</option>
                </select>
              </label>
              <label>
                <span>Pay with</span>
                <select
                  value={fields.payment_method ?? "cash"}
                  onChange={(e) => set("payment_method", e.target.value as "cash" | "benefitpay")}
                >
                  <option value="cash">Cash</option>
                  <option value="benefitpay">BenefitPay</option>
                </select>
              </label>
              <label className="span-2">
                <span>Delivery address</span>
                <input
                  autoComplete="street-address"
                  placeholder="Area, road, building, flat"
                  value={fields.address ?? ""}
                  onChange={(e) => set("address", e.target.value)}
                />
              </label>
            </>
          )}
        </div>
        {error ? <p className="order-form-error">{error}</p> : null}
        <div className="button-row account-actions">
          <button type="submit" className="button button-primary" disabled={status === "saving"}>
            {status === "saving" ? "Saving…" : status === "saved" ? "✓ Saved" : "Save details"}
          </button>
          <button type="button" className="text-link" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </form>
      <ChangePasswordForm />
      <OrderHistory />
    </>
  );
}

type PastOrder = {
  id: string;
  created_at: string;
  items_requested: string;
  order_status: string;
  occasion: string | null;
  account_type: "individual" | "business" | null;
  order_lines: { slug: string; quantity: number | null; mix?: Record<string, number> | null }[] | null;
};

function OtherSignIn() {
  const { signInWithGoogle, sendPhoneCode, verifyPhoneCode } = useAuth();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="other-sign-in">
      <p className="field-hint">Or</p>
      {signInOptions.google ? (
        <button type="button" className="button button-ghost" onClick={async () => setError(await signInWithGoogle())}>
          Continue with Google
        </button>
      ) : null}
      {signInOptions.phone ? (
        <div className="phone-sign-in">
          <input
            type="tel"
            placeholder="+973 phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-label="Phone number"
          />
          {sent ? (
            <>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                aria-label="Code from the text"
              />
              <button
                type="button"
                className="button button-primary"
                onClick={async () => setError(await verifyPhoneCode(phone, code))}
              >
                Sign in
              </button>
            </>
          ) : (
            <button
              type="button"
              className="button button-ghost"
              onClick={async () => {
                const err = await sendPhoneCode(phone);
                setError(err);
                setSent(!err);
              }}
            >
              Text me a code
            </button>
          )}
        </div>
      ) : null}
      {error ? <p className="order-form-error">{error}</p> : null}
    </div>
  );
}

function OrderHistory() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { addMany } = useOrder();
  const { setSelected, setQuantityFor } = useInquiry();
  const { setAudience } = useAudience();

  function again(order: PastOrder) {
    const lines = order.order_lines ?? [];
    if (order.account_type === "business") {
      setAudience("business");
      setSelected(lines.map((l) => l.slug));
      for (const l of lines) if (l.quantity) setQuantityFor(l.slug, String(l.quantity));
      navigate("/wholesale");
    } else {
      setAudience("individual");
      addMany(
        lines
          .filter((l) => l.quantity)
          .map((l) => ({ slug: l.slug, quantity: l.quantity as number, mix: l.mix ?? undefined }))
      );
      navigate("/order");
    }
  }
  const userId = session?.user.id;
  const [orders, setOrders] = useState<PastOrder[] | null>(null);
  useEffect(() => {
    if (!userId) return;
    supabase
      .from("orders")
      .select("id, created_at, items_requested, order_status, occasion, account_type, order_lines")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => setOrders((data as PastOrder[]) ?? []));
  }, [userId]);

  return (
    <aside className="essentials account-history">
      <article>
        <h3>Your orders</h3>
        {orders === null ? (
          <p>Loading…</p>
        ) : orders.length === 0 ? (
          <p>Orders and inquiries you send while signed in will show here.</p>
        ) : (
          <ul>
            {orders.map((o) => (
              <li key={o.id}>
                <strong>
                  {new Date(o.created_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </strong>
                <span className="history-status">{o.order_status}</span>
                <span>{o.items_requested}</span>
                {o.order_lines?.length ? (
                  <button type="button" className="shortlist-button" onClick={() => again(o)}>
                    {o.account_type === "business" ? "Send this inquiry again" : "Order again"}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </article>
    </aside>
  );
}

function NewPasswordForm() {
  const { setNewPassword } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="inquiry-form account-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!passwordOk(password)) {
          setError("Your password doesn't meet all the rules yet.");
          return;
        }
        setError(await setNewPassword(password));
      }}
    >
      <h3>Choose a new password</h3>
      <div className="form-grid">
        <label className="span-2">
          <span>New password *</span>
          <input
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordChecklist password={password} />
        </label>
      </div>
      {error ? <p className="order-form-error">{error}</p> : null}
      <button type="submit" className="button button-primary">
        Save password
      </button>
    </form>
  );
}

/** Change the password while signed in, without going through email. */
function ChangePasswordForm() {
  const { setNewPassword } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <p className="account-hint">
        <button type="button" className="text-link" onClick={() => setOpen(true)}>
          Change password
        </button>
      </p>
    );
  }
  return (
    <form
      className="inquiry-form account-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        if (!passwordOk(password)) return setError("Your password doesn't meet all the rules yet.");
        if (password !== confirm) return setError("The two passwords don't match.");
        setBusy(true);
        const err = await setNewPassword(password);
        setBusy(false);
        if (err) setError(err);
        else {
          setDone(true);
          setPassword("");
          setConfirm("");
        }
      }}
    >
      <h3>Change password</h3>
      <div className="form-grid">
        <label className="span-2">
          <span>New password *</span>
          <input
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setDone(false);
            }}
          />
          <PasswordChecklist password={password} />
        </label>
        <label className="span-2">
          <span>Type it again *</span>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
      </div>
      {error ? <p className="order-form-error">{error}</p> : null}
      {done ? (
        <p className="account-notice" role="status">
          Your password is changed.
        </p>
      ) : null}
      <div className="button-row account-actions">
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? "Saving…" : "Save new password"}
        </button>
        <button type="button" className="text-link" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
