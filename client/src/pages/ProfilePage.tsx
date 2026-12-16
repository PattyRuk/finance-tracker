import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { UserCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { updateMyProfile } from "../services/users";
import type { ProfileInput } from "../types/user";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/20";

function toValue(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user) return;

    setDisplayName(user.displayName ?? "");
    setFirstName(user.firstName ?? "");
    setLastName(user.lastName ?? "");
    setPhone(user.phone ?? "");
    setAddressLine1(user.addressLine1 ?? "");
    setAddressLine2(user.addressLine2 ?? "");
    setCity(user.city ?? "");
    setProvince(user.province ?? "");
    setPostalCode(user.postalCode ?? "");
    setCountry(user.country ?? "");
    setAvatarUrl(user.avatarUrl ?? "");
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const input: ProfileInput = {
      displayName: toValue(displayName),
      firstName: toValue(firstName),
      lastName: toValue(lastName),
      phone: toValue(phone),
      addressLine1: toValue(addressLine1),
      addressLine2: toValue(addressLine2),
      city: toValue(city),
      province: toValue(province),
      postalCode: toValue(postalCode),
      country: toValue(country),
      avatarUrl: toValue(avatarUrl),
    };

    setSaving(true);

    try {
      await updateMyProfile(input);
      await refreshUser();
      setSuccess("Profile saved.");
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const previewName =
    displayName.trim() ||
    [firstName.trim(), lastName.trim()].filter(Boolean).join(" ") ||
    user?.email ||
    "User";

  const initials = previewName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          Account
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Profile settings
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Manage your personal details and how your account appears in FinTrack.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <article className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            Profile picture
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add an image URL for your avatar.
          </p>

          <div className="mt-6 flex flex-col items-center text-center">
            {avatarUrl.trim() ? (
              <img
                src={avatarUrl.trim()}
                alt={previewName}
                className="h-24 w-24 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                {initials ? (
                  <span className="text-2xl font-semibold">{initials}</span>
                ) : (
                  <UserCircle className="h-10 w-10" aria-hidden="true" />
                )}
              </div>
            )}

            <p className="mt-4 font-medium text-slate-900 dark:text-white">
              {previewName}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {user?.email}
            </p>
          </div>

          <label className="mt-6 grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Avatar URL
            <input
              className={inputClass}
              type="url"
              value={avatarUrl}
              onChange={(event) => setAvatarUrl(event.target.value)}
              placeholder="https://example.com/photo.jpg"
            />
          </label>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Use a public image URL (https://...).
          </p>
        </article>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid gap-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Personal details
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Update the basic information for your account.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                Display name
                <input
                  className={inputClass}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="How your name appears"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                Email
                <input
                  className={`${inputClass} cursor-not-allowed opacity-75`}
                  value={user?.email ?? ""}
                  disabled
                  readOnly
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                First name
                <input
                  className={inputClass}
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="First name"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                Last name
                <input
                  className={inputClass}
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Last name"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 md:col-span-2">
                Phone
                <input
                  className={inputClass}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="e.g. 204-555-0100"
                />
              </label>
            </div>

            <div className="border-t border-slate-200 pt-6 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Address
              </h3>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 md:col-span-2">
                  Address line 1
                  <input
                    className={inputClass}
                    value={addressLine1}
                    onChange={(event) => setAddressLine1(event.target.value)}
                    placeholder="Street address"
                  />
                </label>

                <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 md:col-span-2">
                  Address line 2
                  <input
                    className={inputClass}
                    value={addressLine2}
                    onChange={(event) => setAddressLine2(event.target.value)}
                    placeholder="Apartment, suite, etc. (optional)"
                  />
                </label>

                <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                  City
                  <input
                    className={inputClass}
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder="City"
                  />
                </label>

                <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Province / State
                  <input
                    className={inputClass}
                    value={province}
                    onChange={(event) => setProvince(event.target.value)}
                    placeholder="Province or state"
                  />
                </label>

                <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Postal code
                  <input
                    className={inputClass}
                    value={postalCode}
                    onChange={(event) => setPostalCode(event.target.value)}
                    placeholder="Postal / ZIP code"
                  />
                </label>

                <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Country
                  <input
                    className={inputClass}
                    value={country}
                    onChange={(event) => setCountry(event.target.value)}
                    placeholder="Country"
                  />
                </label>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </p>
            )}

            {success && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                {success}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-500 dark:hover:bg-emerald-400"
              >
                {saving ? "Saving..." : "Save profile"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
