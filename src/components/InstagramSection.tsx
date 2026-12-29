import { useEffect } from "react";
import { instagramDmUrl, instagramHandle, instagramPosts, instagramUrl, products } from "../data/site";
import { useMode } from "../lib/audience";

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}

// Loads Instagram's own embed script once, the first time posts are shown.
function useInstagramEmbeds(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (window.instgrm) {
      window.instgrm.Embeds.process();
      return;
    }
    if (document.getElementById("instagram-embed-js")) return;
    const s = document.createElement("script");
    s.id = "instagram-embed-js";
    s.async = true;
    s.src = "https://www.instagram.com/embed.js";
    document.body.appendChild(s);
  }, [enabled]);
}

const followPhotos = ["san-sebastian-cheesecake", "chocolate-chip-cookie", "blue-velvet-cupcake", "classic-tiramisu"];

export function InstagramSection() {
  const mode = useMode();
  const hasPosts = instagramPosts.length > 0;
  useInstagramEmbeds(hasPosts);

  return (
    <section className="instagram-band section-pad">
      <div className="section-shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">On Instagram</p>
            <h2>
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
                @{instagramHandle}
              </a>
            </h2>
          </div>
          <div className="section-heading-side">
            <p>
              {mode === "individual"
                ? "New flavours, today's bakes and occasion boxes show up there first."
                : "See the range on display, new products and what we're baking this week."}
            </p>
            <div className="button-row">
              <a className="button button-primary" href={instagramUrl} target="_blank" rel="noopener noreferrer">
                Follow us <span aria-hidden="true">↗</span>
              </a>
              <a className="text-link" href={instagramDmUrl} target="_blank" rel="noopener noreferrer">
                Message us on Instagram
              </a>
            </div>
          </div>
        </div>

        {hasPosts ? (
          <div className="instagram-posts">
            {instagramPosts.slice(0, 6).map((url) => (
              <blockquote key={url} className="instagram-media" data-instgrm-permalink={url} data-instgrm-version="14">
                <a href={url} target="_blank" rel="noopener noreferrer">
                  View this post on Instagram
                </a>
              </blockquote>
            ))}
          </div>
        ) : (
          <a
            className="instagram-grid"
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open @${instagramHandle} on Instagram`}
          >
            {followPhotos.map((slug) => {
              const p = products.find((x) => x.slug === slug)!;
              return (
                <img key={slug} src={p.image.src} alt="" width={p.image.width} height={p.image.height} loading="lazy" />
              );
            })}
          </a>
        )}
      </div>
    </section>
  );
}
