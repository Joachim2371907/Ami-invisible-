"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, EyeOff, FileUp, ShieldCheck, TriangleAlert } from "lucide-react";
import { importDraw } from "@/lib/actions";
import { parseImport, validateImport } from "@/lib/importDraw";
import { Notice } from "./ui";

const CURRENCIES = ["FCFA", "€", "$", "GNF", "MAD"];

export function ImportForm() {
  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [organizerInList, setOrganizerInList] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("FCFA");
  const [exchangeDate, setExchangeDate] = useState("");
  const [country, setCountry] = useState("237");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const parsed = useMemo(() => parseImport(text), [text]);
  const problems = useMemo(
    () => (parsed.rows.length ? [...parsed.errors, ...validateImport(parsed.rows)] : parsed.errors),
    [parsed],
  );
  const names = useMemo(() => [...parsed.rows.map((r) => r.giver)].sort((a, b) => a.localeCompare(b, "fr")), [parsed]);
  const withPhone = parsed.rows.filter((r) => r.phone).length;
  const valid = parsed.rows.length > 0 && problems.length === 0;

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (/\.(xlsx?|pdf|docx?)$/i.test(file.name)) {
      setError("Ce format n'est pas lu directement. Dans Excel : Fichier → Enregistrer sous → CSV. Ou copie-colle le tableau ci-dessous.");
      return;
    }
    setError(null);
    setFileName(file.name);
    // Excel often saves CSV files in Windows-1252, not UTF-8: keep the accents right.
    const buf = await file.arrayBuffer();
    let content: string;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(buf);
    } catch {
      content = new TextDecoder("windows-1252").decode(buf);
    }
    setText(content);
  }

  function submit() {
    setError(null);
    if (!name.trim()) return setError("Donne un nom au groupe.");
    if (!valid) return setError(problems[0] ?? "Ajoute le tirage.");
    if (!organizerInList && !organizer.trim()) return setError("Entre ton prénom (organisateur).");
    startTransition(async () => {
      const res = await importDraw({ name, organizer, organizerInList, budget, currency, exchangeDate, country, text });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-creme/95 px-4 py-3 backdrop-blur">
        <Link href="/" aria-label="Retour" className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-black/5">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Importer un tirage déjà fait</h1>
          <p className="text-xs text-gris">Chacun découvrira son ami invisible avec son prénom et un code</p>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-2">
        <div className="card flex flex-col gap-4">
          <label>
            <span className="label">Nom du groupe</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Amis invisibles de la chorale" maxLength={40} />
          </label>
          <div>
            <span className="label">Budget par cadeau</span>
            <div className="flex gap-2">
              <input className="input" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))} placeholder="5000" aria-label="Montant du budget" />
              <select className="input w-28" value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Devise">
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <label>
            <span className="label">Date de l&apos;échange</span>
            <input type="date" className="input" value={exchangeDate} onChange={(e) => setExchangeDate(e.target.value)} />
          </label>
        </div>

        <div className="card flex flex-col gap-3">
          <p className="font-extrabold">Le tirage</p>
          <p className="text-sm text-gris">
            Une ligne par personne : <b>qui offre</b>, <b>à qui</b>, et si tu veux son <b>numéro WhatsApp</b>, séparés par
            un point-virgule, une virgule ou une tabulation. Tu peux copier-coller les colonnes d&apos;un tableau Excel ou Word.
          </p>
          <label className="btn-outline cursor-pointer">
            <FileUp className="size-4" /> {fileName || "Choisir un fichier CSV ou texte"}
            <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <textarea
            className="input min-h-36 py-3 font-mono text-xs"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setFileName("");
            }}
            placeholder={"Joachim;Marie;690123456\nMarie;Paul;677000000\nPaul;Joachim"}
            spellCheck={false}
          />
          <p className="hint flex items-center gap-1.5">
            <EyeOff className="size-3.5" /> Les binômes ne sont jamais réaffichés après l&apos;import.
          </p>
          {text.trim() && (
            valid ? (
              <Notice tone="ok" icon={<CheckCircle2 className="size-4" />}>
                <p className="font-bold">
                  {parsed.rows.length} participants, {parsed.rows.length} attributions : le tirage est valide.
                </p>
                <p className="mt-1">
                  Personne ne se tire soi-même, chacun offre et reçoit un seul cadeau. {withPhone} numéro{withPhone > 1 ? "s" : ""} WhatsApp
                  trouvé{withPhone > 1 ? "s" : ""}{withPhone < parsed.rows.length ? " : tu pourras ajouter les autres ensuite." : "."}
                </p>
              </Notice>
            ) : (
              <Notice tone="danger" icon={<TriangleAlert className="size-4" />}>
                <p className="font-bold">À corriger avant l&apos;import :</p>
                <ul className="mt-1 list-disc pl-4">
                  {problems.slice(0, 6).map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {problems.length > 6 && <p className="mt-1">… et {problems.length - 6} autre(s).</p>}
              </Notice>
            )
          )}
        </div>

        <div className="card flex flex-col gap-4">
          <label>
            <span className="label">Toi, l&apos;organisateur, tu es dans la liste ?</span>
            <select className="input" value={organizerInList} onChange={(e) => setOrganizerInList(e.target.value)}>
              <option value="">Non, je ne participe pas</option>
              {names.map((n) => (
                <option key={n} value={n}>
                  Oui, je suis {n}
                </option>
              ))}
            </select>
          </label>
          {!organizerInList && (
            <label>
              <span className="label">Ton prénom</span>
              <input className="input" value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="Joachim" maxLength={40} />
            </label>
          )}
          <label>
            <span className="label">Indicatif par défaut des numéros</span>
            <select className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="237">Cameroun (+237)</option>
              <option value="225">Côte d&apos;Ivoire (+225)</option>
              <option value="221">Sénégal (+221)</option>
              <option value="241">Gabon (+241)</option>
              <option value="242">Congo (+242)</option>
              <option value="243">RD Congo (+243)</option>
              <option value="33">France (+33)</option>
              <option value="32">Belgique (+32)</option>
              <option value="1">Canada / États-Unis (+1)</option>
            </select>
            <span className="hint mt-1.5 block">Utilisé pour les numéros écrits sans indicatif (ex : 690 12 34 56).</span>
          </label>
        </div>

        <Notice icon={<ShieldCheck className="size-4" />}>
          Chaque participant recevra un <b>code secret à 4 chiffres</b>. Pour voir son ami invisible, il ouvre le lien du groupe,
          choisit son prénom et tape son code. Après 5 codes faux, le prénom est bloqué.
        </Notice>
      </main>

      <div className="sticky bottom-0 flex flex-col gap-2 bg-gradient-to-t from-creme via-creme to-creme/0 px-4 pb-5 pt-6">
        {error && (
          <p className="error-text text-center" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="btn-primary w-full" onClick={submit} disabled={pending}>
          {pending ? "Import…" : "Importer le tirage"}
        </button>
      </div>
    </div>
  );
}
