import { asset } from "../data/site";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <img
      className={`logo ${className}`}
      src={asset("brand/dessora-logo.svg")}
      alt="Dessora, the aura of desserts"
      width={1031}
      height={346}
    />
  );
}

export function Slogan({ className = "" }: { className?: string }) {
  return (
    <img
      className={`slogan ${className}`}
      src={asset("brand/sweetness-supplied.svg")}
      alt="Sweetness, Supplied."
      width={1346}
      height={176}
    />
  );
}
