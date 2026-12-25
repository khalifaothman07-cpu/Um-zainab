import { Link } from "react-router-dom";
import { brand } from "../data/site";

export function Policies() {
  return (
    <main id="main-content" className="section-shell section-pad policies-page">
      <p className="eyebrow">Policies</p>
      <h1>Privacy, terms &amp; refunds</h1>
      <p className="policies-intro">
        {brand.name} is a dessert supplier operating in the Kingdom of Bahrain,
        registered under CR {brand.cr}. This page explains how we handle your
        information, the terms we supply on, and how cancellations work.
      </p>

      <section className="policy-section">
        <h2>Business details</h2>
        <ul>
          <li>{brand.name}: dessert supplier for individuals and businesses</li>
          <li>Commercial Registration (CR): {brand.cr}</li>
          <li>Operating in the Kingdom of Bahrain</li>
        </ul>
      </section>

      <section className="policy-section">
        <h2>Privacy &amp; how we use your data</h2>
        <p>
          When you place an order, we collect your name, phone number, delivery
          address (if you choose delivery), date and any notes. When you send a
          wholesale inquiry, we collect your business name, contact name, phone
          number, and any email, location, volume or notes you choose to share.
          We use this only to prepare your order or respond to your inquiry,
          supply your business, and keep records of what we've supplied.
        </p>
        <p>
          Inquiry data is stored with Supabase on servers in the EU. Access is
          restricted to the {brand.name} team and protected by a login.
          Connections to this site are encrypted (HTTPS). We do not sell, rent
          or share your information with third parties beyond what's strictly
          needed to fulfil your orders.
        </p>
        <p>
          If you create an account, we keep your email, the details you save
          and your order history so we can fill them in for you. You can
          change them any time on your account page, or ask us to delete
          your account.
        </p>
        <p>
          Your order and product shortlist are remembered on your own device using your
          browser's local storage. It never leaves your device unless you place
          an order or send an inquiry. We don't use third-party analytics or advertising trackers
          on this site.
        </p>
        <p>
          In line with Bahrain's Personal Data Protection Law, you can ask what
          information we hold about you, have it corrected, or request its
          deletion once it's no longer needed for our records. Message us on
          WhatsApp to do so.
        </p>
      </section>

      <section className="policy-section">
        <h2>Individual orders</h2>
        <ul>
          <li>Orders are confirmed by us on WhatsApp, including the pickup or delivery time.</li>
          <li>Single-serve desserts are priced per piece. San Sebastián cheesecake and tiramisu are priced by weight. Prices are in Bahraini Dinar.</li>
          <li>The minimum order is 6 BD, before delivery.</li>
          <li>Delivery is 1 BD, or 2.5 BD to Diyar Al Muharraq and Durrat Al Bahrain, and free on orders over 15 BD.</li>
          <li>Delivery orders are paid by BenefitPay. Pickup orders can be paid in cash or by BenefitPay.</li>
        </ul>
      </section>

      <section className="policy-section">
        <h2>Supply terms for businesses</h2>
        <ul>
          <li>We supply businesses within the Kingdom of Bahrain.</li>
          <li>
            Pricing, minimum order quantities and delivery schedules are set per
            account and confirmed in writing (including by WhatsApp) before
            supply begins. The confirmed price applies to that order.
          </li>
          <li>Prices are in Bahraini Dinar and may be reviewed with notice.</li>
          <li>
            Our desserts may contain nuts, dairy, gluten and eggs. We will share
            ingredient information on request, but cannot guarantee an
            allergen-free environment. Please communicate allergen labelling
            requirements before ordering.
          </li>
          <li>
            Storage and serving guidance is provided with your quote. Products
            must be stored as instructed once delivered.
          </li>
        </ul>
      </section>

      <section className="policy-section">
        <h2>Cancellations &amp; refunds</h2>
        <p>Because every batch is made fresh for your order:</p>
        <ul>
          <li>
            Cancel or change an order <strong>at least 3 days before</strong> its
            confirmed delivery date at no charge.
          </li>
          <li>
            Changes within 3 days of delivery may be charged, as ingredients and
            preparation are usually underway.
          </li>
          <li>
            If there's an issue with a delivery, tell us on the day with photos
            and we'll make it right with a replacement or credit.
          </li>
          <li>If we can't fulfil an order on our side, you won't be charged for it.</li>
        </ul>
      </section>

      <section className="policy-section">
        <h2>Legal</h2>
        <p>
          These terms are governed by the laws of the Kingdom of Bahrain. Photos,
          branding and written content on this site belong to {brand.name} and
          shouldn't be reused without permission.
        </p>
      </section>

      <p className="policies-contact">
        Questions? <Link to="/wholesale">Get in touch</Link>.
      </p>
    </main>
  );
}
