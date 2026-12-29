import { detailsFor } from "../data/details";
import { brand, products, whatsappNumberDisplay } from "../data/site";

// One-page product spec sheet for cafés and other trade customers.
export function SpecSheet() {
  const soon = "Coming soon";
  return (
    <main id="main-content" className="section-shell section-pad spec-page">
      <div className="spec-head">
        <div>
          <p className="eyebrow">{brand.name} · Trade spec sheet</p>
          <h1>Product specifications</h1>
          <p>Portion, shelf life, storage and allergens for every dessert in the range.</p>
        </div>
        <button type="button" className="button button-primary spec-print" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>
      <div className="spec-table-wrap">
        <table className="spec-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Portion</th>
              <th>Shelf life</th>
              <th>Storage</th>
              <th>Allergens</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const d = detailsFor(p.slug);
              return (
                <tr key={p.slug}>
                  <td data-l="Product">
                    <strong>{p.name}</strong>
                    <br />
                    <small>{p.category}</small>
                  </td>
                  <td data-l="Portion">{d.portion ?? soon}</td>
                  <td data-l="Shelf life">{d.shelfLife ?? soon}</td>
                  <td data-l="Storage">{d.storage ?? soon}</td>
                  <td data-l="Allergens">
                    {d.allergens ? d.allergens.join(", ") || "None of the main allergens" : soon}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="field-hint">
        {brand.name} · CR {brand.cr} · WhatsApp {whatsappNumberDisplay}. Our kitchen handles nuts, dairy, gluten and
        eggs.
      </p>
    </main>
  );
}
