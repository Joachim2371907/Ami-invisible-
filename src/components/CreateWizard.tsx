"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowLeftRight, Info, Plus, Trash2, Users, X } from "lucide-react";
import { createGroup } from "@/lib/actions";
import { Avatar, Notice, Steps } from "./ui";

const CURRENCIES = ["FCFA", "€", "$", "GNF", "MAD"];
const TITLES = ["Informations", "Qui participe ?", "Règles du tirage"];

export function CreateWizard() {
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("FCFA");
  const [exchangeDate, setExchangeDate] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineTime, setDeadlineTime] = useState("20:00");

  const [people, setPeople] = useState<string[]>([]);
  const [newPerson, setNewPerson] = useState("");

  const [exclusions, setExclusions] = useState<Array<[number, number]>>([]);
  const [exA, setExA] = useState("");
  const [exB, setExB] = useState("");

  const everyone = [organizer.trim() || "Moi", ...people];

  function validateStep1(): string | null {
    if (!name.trim()) return "Donne un nom au groupe.";
    if (!organizer.trim()) return "Entre ton prénom.";
    if (budget && Number(budget) < 0) return "Le budget doit être positif.";
    if (deadlineDate) {
      const d = new Date(`${deadlineDate}T${deadlineTime || "20:00"}`);
      if (d.getTime() <= Date.now()) return "La date limite d'inscription doit être dans le futur.";
      if (exchangeDate && deadlineDate > exchangeDate) {
        return "La date limite d'inscription doit être avant la date de l'échange.";
      }
    }
    return null;
  }

  function addPerson() {
    const n = newPerson.replace(/\s+/g, " ").trim();
    if (!n) return;
    if (everyone.some((p) => p.toLowerCase() === n.toLowerCase())) {
      setError(`« ${n} » est déjà dans la liste. Ajoute une initiale (${n} K.).`);
      return;
    }
    setPeople([...people, n]);
    setNewPerson("");
    setError(null);
  }

  function removePerson(i: number) {
    const idx = i + 1; // index in everyone
    setPeople(people.filter((_, j) => j !== i));
    setExclusions(
      exclusions
        .filter(([a, b]) => a !== idx && b !== idx)
        .map(([a, b]) => [a > idx ? a - 1 : a, b > idx ? b - 1 : b]),
    );
  }

  function addExclusion() {
    const a = Number(exA);
    const b = Number(exB);
    if (exA === "" || exB === "" || a === b) {
      setError("Choisis deux personnes différentes.");
      return;
    }
    if (exclusions.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) {
      setError("Cette exclusion existe déjà.");
      return;
    }
    setExclusions([...exclusions, [a, b]]);
    setExA("");
    setExB("");
    setError(null);
  }

  function next() {
    const err = step === 1 ? validateStep1() : null;
    setError(err);
    if (!err) setStep(step + 1);
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await createGroup({
        name,
        organizer,
        budget,
        currency,
        exchangeDate,
        deadline: deadlineDate ? new Date(`${deadlineDate}T${deadlineTime || "20:00"}`).toISOString() : "",
        participants: people,
        exclusions,
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 flex flex-col gap-3 bg-creme/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          {step === 1 ? (
            <Link href="/" aria-label="Retour" className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-black/5">
              <ArrowLeft className="size-5" />
            </Link>
          ) : (
            <button
              type="button"
              aria-label="Étape précédente"
              onClick={() => {
                setError(null);
                setStep(step - 1);
              }}
              className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-black/5"
            >
              <ArrowLeft className="size-5" />
            </button>
          )}
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Créer un groupe</h1>
            <p className="text-xs text-gris">
              Étape {step} sur 3 · {TITLES[step - 1]}
            </p>
          </div>
        </div>
        <Steps current={step} total={3} />
      </header>

      <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-2">
        {step === 1 && (
          <div className="card flex flex-col gap-4">
            <label>
              <span className="label">Nom du groupe</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Noël en famille" maxLength={40} />
            </label>
            <label>
              <span className="label">Ton prénom (organisateur)</span>
              <input className="input" value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="Thomas" maxLength={40} />
            </label>
            <div>
              <span className="label">Budget par cadeau</span>
              <div className="flex gap-2">
                <input
                  className="input"
                  inputMode="numeric"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))}
                  placeholder="10000"
                  aria-label="Montant du budget"
                />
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
            <div>
              <span className="label">Date limite d&apos;inscription</span>
              <div className="flex gap-2">
                <input type="date" className="input" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} aria-label="Jour limite" />
                <input type="time" className="input w-32" value={deadlineTime} onChange={(e) => setDeadlineTime(e.target.value)} aria-label="Heure limite" />
              </div>
              <p className="hint mt-1.5">
                Le tirage se fera automatiquement à cette date. Tu pourras aussi le lancer avant. Laisse vide pour le
                lancer toi-même.
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <>
            <div className="card flex flex-col gap-3">
              <span className="label">Ajouter un participant par prénom</span>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addPerson();
                }}
              >
                <input className="input" value={newPerson} onChange={(e) => setNewPerson(e.target.value)} placeholder="Ex : Fatou" maxLength={40} />
                <button className="btn-primary size-12 shrink-0 rounded-full px-0" aria-label="Ajouter">
                  <Plus className="size-5" />
                </button>
              </form>
            </div>
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 font-extrabold">
                <Users className="size-4 text-sapin" /> {everyone.length} participant{everyone.length > 1 ? "s" : ""}
              </p>
              <span className="hint">Minimum 3 pour le tirage</span>
            </div>
            <ul className="flex flex-col gap-2">
              {everyone.map((p, i) => (
                <li key={p + i} className="card flex items-center gap-3 py-2.5">
                  <Avatar name={p} tone={i} />
                  <span className="flex-1 font-bold">{p}</span>
                  {i === 0 ? (
                    <span className="badge-warn">Organisateur</span>
                  ) : (
                    <button type="button" onClick={() => removePerson(i - 1)} aria-label={`Retirer ${p}`} className="grid size-9 place-items-center rounded-full text-gris hover:bg-sable">
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <Notice icon={<Info className="size-4" />}>
              Tu peux aussi laisser les autres s&apos;inscrire eux-mêmes avec le lien d&apos;invitation, à l&apos;étape suivante.
            </Notice>
          </>
        )}

        {step === 3 && (
          <>
            <Notice icon={<Info className="size-4" />}>
              Empêche certaines personnes de se tirer entre elles (couples, même foyer). Une exclusion marche dans les deux sens.
            </Notice>
            {exclusions.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="label">Exclusions actives ({exclusions.length})</p>
                {exclusions.map(([a, b]) => (
                  <div key={`${a}-${b}`} className="card flex items-center gap-2 py-2.5">
                    <span className="flex-1 font-bold">
                      {everyone[a]} <ArrowLeftRight className="mx-1 inline size-4 text-cerise" /> {everyone[b]}
                    </span>
                    <button
                      type="button"
                      aria-label="Supprimer l'exclusion"
                      onClick={() => setExclusions(exclusions.filter(([x, y]) => !(x === a && y === b)))}
                      className="grid size-9 place-items-center rounded-full text-gris hover:bg-sable"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="card flex flex-col gap-3">
              <p className="font-extrabold">Nouvelle exclusion</p>
              {everyone.length < 2 ? (
                <p className="hint">Ajoute des participants à l&apos;étape précédente pour créer des exclusions.</p>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <select className="input" value={exA} onChange={(e) => setExA(e.target.value)} aria-label="Première personne">
                      <option value="">Choisir</option>
                      {everyone.map((p, i) => (
                        <option key={i} value={i}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <ArrowLeftRight className="size-5 shrink-0 text-gris" />
                    <select className="input" value={exB} onChange={(e) => setExB(e.target.value)} aria-label="Deuxième personne">
                      <option value="">Choisir</option>
                      {everyone.map((p, i) => (
                        <option key={i} value={i}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="button" className="btn-outline" onClick={addExclusion}>
                    <Plus className="size-4" /> Ajouter une exclusion
                  </button>
                </>
              )}
            </div>
            <p className="hint text-center">Tu pourras modifier tout ça depuis ton tableau de bord.</p>
          </>
        )}
      </main>

      <div className="sticky bottom-0 flex flex-col gap-2 bg-gradient-to-t from-creme via-creme to-creme/0 px-4 pb-5 pt-6">
        {error && (
          <p className="error-text text-center" role="alert">
            {error}
          </p>
        )}
        {step < 3 ? (
          <button type="button" className="btn-primary w-full" onClick={next}>
            Continuer
          </button>
        ) : (
          <button type="button" className="btn-primary w-full" onClick={submit} disabled={pending}>
            {pending ? "Création…" : "Créer le groupe"}
          </button>
        )}
      </div>
    </div>
  );
}
