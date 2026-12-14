export function formatMoney(amount: number | null, currency: string): string {
  if (amount == null) return "Libre";
  const n = new Intl.NumberFormat("fr-FR").format(amount).replace(/ | /g, " ");
  return currency === "€" || currency === "$" ? `${n} ${currency}` : `${n} ${currency}`;
}

/** "2026-12-24" -> "24 décembre 2026", independent of the server's time zone. */
export function formatDay(ymd: string | null, opts: Intl.DateTimeFormatOptions = {}): string {
  if (!ymd) return "À définir";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("fr-FR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...opts,
  });
}

/** WhatsApp link with a prepared message; with a phone number it opens that private chat. */
export function whatsappUrl(text: string, phone?: string | null): string {
  return `https://wa.me/${phone ?? ""}?text=${encodeURIComponent(text)}`;
}

export function codeMessage(opts: { name: string; group: string; url: string; pin: string; drawn: boolean }): string {
  const intro = opts.drawn
    ? `Le tirage des Amis Invisibles « ${opts.group} » est fait.\nPour découvrir à qui tu offres un cadeau :`
    : `Tu participes aux Amis Invisibles « ${opts.group} ».\nPour remplir ta liste d'envies, puis découvrir ton ami invisible après le tirage :`;
  return [
    `Bonjour ${opts.name} !`,
    intro,
    `1. Ouvre ce lien : ${opts.url}`,
    `2. Choisis ton prénom : ${opts.name}`,
    `3. Tape ton code secret : ${opts.pin}`,
    "",
    "Ne partage ce code avec personne : c'est lui qui garde la surprise.",
  ].join("\n");
}

export function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}
