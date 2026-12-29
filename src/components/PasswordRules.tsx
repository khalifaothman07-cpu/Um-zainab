// Basic password rules, shown as a live checklist under every "new password"
// box. Supabase Auth enforces the same rules on the server (set in the
// dashboard), so they can't be skipped by changing the page.
export const passwordRules: { label: string; test: (p: string) => boolean }[] = [
  { label: "At least 10 characters", test: (p) => p.length >= 10 },
  { label: "A capital letter", test: (p) => /[A-Z]/.test(p) },
  { label: "A small letter", test: (p) => /[a-z]/.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
];

export function passwordOk(password: string): boolean {
  return passwordRules.every((r) => r.test(password));
}

export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className="password-rules" aria-label="Password rules">
      {passwordRules.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.label} className={met ? "is-met" : ""}>
            <span aria-hidden="true">{met ? "✓" : "○"}</span> <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
