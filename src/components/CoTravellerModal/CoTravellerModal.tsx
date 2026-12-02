import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import "./CoTravellerModal.css";

const M = "/figma/co-traveller-modal/";
const PF = "/figma/desktop-profile-form/";
const CHECKED = "/figma/booking/checkbox-checked.svg";
const BT = "/figma/booking-travellers/";
/** Picker value for "+ Add New Traveller". */
const NEW = "__new__";

export const ID_TYPES = ["Aadhaar Card", "Passport", "Driving Licence", "Voter ID"];

export const GENDERS = ["Male", "Female", "Other"];
export const NATIONALITIES = ["Indian", "Nepalese", "Bhutanese", "Sri Lankan", "Bangladeshi", "Other"];
/** Dial code → label shown in the picker ("IN +91"). */
const COUNTRY_CODES: Record<string, string> = {
  "+91": "IN +91",
  "+977": "NP +977",
  "+975": "BT +975",
  "+94": "LK +94",
  "+880": "BD +880",
  "+1": "US +1",
  "+44": "UK +44",
  "+971": "AE +971",
};

/** Everything the "Traveller Details" form captures (Figma 11991:36094). */
export interface TravellerDetails {
  isSelf: boolean;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  nationality: string;
  /** ISO yyyy-mm-dd */
  dob: string;
  email: string;
  countryCode: string;
  whatsapp: string;
  altCountryCode: string;
  altPhone: string;
  // ── Booking-only details (Figma 11988:35736) ──
  isPrimary?: boolean;
  transport?: string;
  flight?: string;
  idType?: string;
  idNumber?: string;
  pan?: string;
  passportNo?: string;
  /** ISO yyyy-mm-dd */
  passportValid?: string;
  /** File name of the uploaded passport front (the file itself is not stored). */
  passportFile?: string;
}

/** Extra configuration that turns the modal into the booking traveller form. */
export interface BookingTravellerConfig {
  /** e.g. "Traveller 1: Personal Details" */
  title: string;
  /** Saved co-travellers offered in the picker at the top. */
  saved: (TravellerDetails & { id: string })[];
  transportOptions: string[];
  flightOptions: string[];
  /** Earliest acceptable passport expiry (ISO) and how to phrase it. */
  passportMinDate: string;
  passportMinLabel: string;
  /** International bookings need the passport front uploaded. */
  passportRequired: boolean;
  /** Show the "Mark As Primary Traveller" option (hidden once another
   *  traveller on the booking is primary). Default true. */
  showPrimary?: boolean;
  /** "Are you booking for yourself?" is on and no other traveller on the
   *  booking is marked as the account holder: the primary option becomes
   *  "Mark These Details As Yours." (which also makes them primary). */
  showSelf?: boolean;
  /** PAN (TCS) and passport only apply to international trips. Default true. */
  showPan?: boolean;
  showPassport?: boolean;
  /** Gendered services (e.g. "Sharing — Triple (Female)") preset the gender;
   *  female-only allocations lock it to Female. */
  gender?: string;
  /** Set by checkout: documents then follow nationality × destination (see
   *  `travellerDocs`) instead of showPan / showPassport. */
  international?: boolean;
  /** Lock `gender` even when it isn't Female (a male-only booking). */
  lockGender?: boolean;
}

/** Which documents a booking traveller provides:
 *  Indian + domestic trip → Identification Proof; Indian + international →
 *  PAN Card and Passport; any other nationality → Passport only. Without
 *  `international` (My Bookings) the older showPan / showPassport flags apply. */
export function travellerDocs(nationality: string, booking: BookingTravellerConfig) {
  if (booking.international === undefined)
    return {
      id: true,
      pan: booking.showPan !== false,
      passport: booking.showPassport !== false,
      required: false,
    };
  const indian = nationality === "Indian";
  return {
    id: indian && !booking.international,
    pan: indian && booking.international,
    passport: booking.international || !indian,
    required: true,
  };
}

/** Female-only allocations (and every allocation on a female-/male-only
 *  booking) can't be changed to another gender. */
const lockedGender = (booking?: BookingTravellerConfig) =>
  booking?.gender && (booking.gender === "Female" || booking.lockGender) ? booking.gender : undefined;

/** "Shivam Trivedi (Self) | 06 Dec 1994" — the saved-traveller picker row. */
export function savedTravellerLabel(t: TravellerDetails): string {
  const name = [t.firstName, t.middleName, t.lastName].map((x) => (x ?? "").trim()).filter(Boolean).join(" ");
  const d = t.dob ? new Date(`${t.dob}T00:00:00`) : null;
  const dob = d && !isNaN(d.getTime())
    ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "";
  return [`${name}${t.isSelf ? " (Self)" : ""}`, dob].filter(Boolean).join(" | ");
}

/** The personal (co-traveller collection) fields of a traveller. */
export const PERSONAL_FIELDS = [
  "firstName", "middleName", "lastName", "gender", "nationality", "dob",
  "email", "countryCode", "whatsapp", "altCountryCode", "altPhone",
] as const satisfies readonly (keyof TravellerDetails)[];

export const EMPTY_TRAVELLER: TravellerDetails = {
  isSelf: false,
  firstName: "",
  middleName: "",
  lastName: "",
  gender: "",
  nationality: "Indian",
  dob: "",
  email: "",
  countryCode: "+91",
  whatsapp: "",
  altCountryCode: "+91",
  altPhone: "",
};

type Errors = Partial<Record<keyof TravellerDetails, string>>;

function validate(d: TravellerDetails, booking?: BookingTravellerConfig): Errors {
  const e: Errors = {};
  if (booking) {
    if (booking.gender && d.gender && d.gender !== booking.gender)
      e.gender = `This service is for ${booking.gender.toLowerCase()} travellers`;
    const docs = travellerDocs(d.nationality, booking);
    if (docs.id) {
      if (docs.required && !d.idType) e.idType = "Select an ID type";
      if ((d.idType || docs.required) && !d.idNumber?.trim()) e.idNumber = "Enter the ID number";
    }
    if (docs.pan) {
      if (docs.required && !d.pan) e.pan = "Enter the PAN number";
      else if (d.pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(d.pan)) e.pan = "Enter a valid PAN (e.g. ABCDE1234F)";
    }
    if (docs.passport) {
      if (docs.required && !d.passportNo?.trim()) e.passportNo = "Enter the passport number";
      if (docs.required && !d.passportValid) e.passportValid = "Enter the passport validity";
      else if (d.passportValid && d.passportValid < booking.passportMinDate)
        e.passportValid = `Passport must be valid till ${booking.passportMinLabel}`;
      if ((docs.required || booking.passportRequired) && !d.passportFile)
        e.passportFile = "Upload the passport front page";
    }
  }
  if (!d.firstName.trim()) e.firstName = "Enter first name";
  if (!d.gender) e.gender = "Select gender";
  if (!d.dob) e.dob = "Enter date of birth";
  else if (new Date(d.dob) > new Date()) e.dob = "Date of birth can't be in the future";
  if (!/^\S+@\S+\.\S+$/.test(d.email.trim())) e.email = "Enter a valid email";
  if (!/^\d{10}$/.test(d.whatsapp)) e.whatsapp = "Enter a 10-digit number";
  if (d.altPhone && !/^\d{10}$/.test(d.altPhone)) e.altPhone = "Enter a 10-digit number";
  return e;
}

/** Floating-label text input: the label sits on the border once filled. */
function Field({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  inputMode,
  trailing,
  autoFocus,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  inputMode?: "text" | "tel" | "email" | "numeric";
  trailing?: React.ReactNode;
  autoFocus?: boolean;
}) {
  return (
    <div className={`ctm-field${error ? " ctm-field--error" : ""}`}>
      <input
        id={id}
        className="ctm-input"
        type={type}
        inputMode={inputMode}
        placeholder=" "
        value={value}
        autoFocus={autoFocus}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <label htmlFor={id} className="ctm-label">
        {label}
      </label>
      {trailing && <span className="ctm-trailing">{trailing}</span>}
      {error && (
        <p id={`${id}-err`} className="ctm-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Floating-label select with the design's drop-down arrow. */
function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  error,
  compact,
  labels,
  placeholder,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
  /** Locked (e.g. gender on a female-only allocation). */
  disabled?: boolean;
  labels?: Record<string, string>;
  /** Text shown in the closed select while empty (label stays as placeholder). */
  placeholder?: string;
  onChange: (v: string) => void;
  error?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`ctm-field ctm-field--select${value ? " ctm-field--filled" : ""}${
        compact ? " ctm-field--code" : ""
      }${placeholder ? " ctm-field--ph" : ""}${error ? " ctm-field--error" : ""}${disabled ? " ctm-field--locked" : ""}`}
    >
      <select
        id={id}
        className="ctm-input ctm-select"
        value={value}
        disabled={disabled}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="" disabled hidden>{placeholder ?? ""}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {labels?.[o] ?? o}
          </option>
        ))}
      </select>
      <label htmlFor={id} className="ctm-label">
        {label}
      </label>
      <img className="ctm-trailing ctm-arrow" src={`${PF}icon-dropdown.svg`} width={24} height={24} alt="" aria-hidden />
      {error && <p className="ctm-error">{error}</p>}
    </div>
  );
}

/**
 * Centered "Traveller Details" modal over a 25% grey scrim — used to add or
 * edit a co-traveller (Figma 11991:36094). Below 1024px it becomes a bottom
 * sheet with a sticky Cancel / Save bar (Figma 10224:19182 account form,
 * 5131:7005 booking form). Rendered into <body> so it sits
 * above the fixed account rail and header.
 */
export default function CoTravellerModal({
  open,
  initial,
  self,
  booking,
  title,
  onSave,
  onClose,
}: {
  open: boolean;
  initial?: TravellerDetails;
  /** Account holder's details, used when "Mark as Self" is ticked. */
  self?: Partial<TravellerDetails>;
  /** When set, renders the booking traveller form (picker, primary flag,
   *  services, ID / PAN / passport). */
  booking?: BookingTravellerConfig;
  /** Mobile-only heading for the account co-traveller form, e.g.
   *  "Traveller 3: Personal Details" (Figma 10224:19182). Desktop always reads
   *  "Traveller Details"; ignored when `booking` is set (it has its own title). */
  title?: string;
  /** `sourceId` is the saved traveller picked in the booking form, if any. */
  onSave: (d: TravellerDetails, sourceId?: string) => void;
  onClose: () => void;
}) {
  const [d, setD] = useState<TravellerDetails>(initial ?? EMPTY_TRAVELLER);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const dobRef = useRef<HTMLInputElement>(null);
  const validRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pickedId, setPickedId] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  // Escape closes the modal.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const docs = booking
    ? travellerDocs(d.nationality, booking)
    : { id: false, pan: false, passport: false, required: false };
  const req = docs.required ? "*" : "";

  const set = <K extends keyof TravellerDetails>(k: K, v: TravellerDetails[K]) => {
    const next = { ...d, [k]: v };
    setD(next);
    if (submitted) setErrors(validate(next, booking));
  };

  const toggleSelf = () => {
    const isSelf = !d.isSelf;
    const next = isSelf ? { ...d, ...self, isSelf } : { ...d, isSelf };
    setD(next);
    if (submitted) setErrors(validate(next, booking));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const fixed = { ...d, gender: lockedGender(booking) ?? d.gender };
    const errs = validate(fixed, booking);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const out: TravellerDetails = { ...fixed, firstName: d.firstName.trim() };
    if (booking) {
      // Keep only the documents this traveller provides (nationality may
      // have changed after some were filled in).
      const docs = travellerDocs(d.nationality, booking);
      if (!docs.id) Object.assign(out, { idType: "", idNumber: "" });
      if (!docs.pan) out.pan = "";
      if (!docs.passport) Object.assign(out, { passportNo: "", passportValid: "", passportFile: "" });
    }
    onSave(out, pickedId && pickedId !== NEW ? pickedId : undefined);
  };

  /** Picker: copy a saved traveller's personal details into the form. */
  const pick = (id: string) => {
    setPickedId(id);
    setPickerOpen(false);
    if (id === NEW) {
      // Fresh form for a new traveller; booking-only choices are kept.
      const next: TravellerDetails = { ...EMPTY_TRAVELLER, isSelf: d.isSelf, isPrimary: d.isPrimary, transport: d.transport, flight: d.flight, gender: booking?.gender ?? "" };
      setD(next);
      if (submitted) setErrors(validate(next, booking));
      return;
    }
    const t = booking?.saved.find((x) => x.id === id);
    if (!t) return;
    const next: TravellerDetails = {
      ...d,
      firstName: t.firstName,
      middleName: t.middleName,
      lastName: t.lastName,
      gender: lockedGender(booking) ?? t.gender,
      nationality: t.nationality || d.nationality,
      dob: t.dob,
      email: t.email,
      countryCode: t.countryCode,
      whatsapp: t.whatsapp,
      altCountryCode: t.altCountryCode,
      altPhone: t.altPhone,
      // "Mark as yours" follows the pick: your own saved entry checks it,
      // anyone else's clears it (and with it the primary flag).
      ...(booking?.showSelf ? { isSelf: !!t.isSelf, isPrimary: !!t.isSelf } : {}),
    };
    setD(next);
    if (submitted) setErrors(validate(next, booking));
  };

  const openPicker = (el: HTMLInputElement | null) => {
    if (!el) return;
    el.focus();
    try {
      el.showPicker?.();
    } catch {
      /* showPicker needs a user gesture in some browsers */
    }
  };

  const verified = /^\d{10}$/.test(d.whatsapp);
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 10);

  return createPortal(
    <div className="ctm-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="ctm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ctm-title"
        onSubmit={submit}
        noValidate
      >
        <div className="ctm-head">
          <div className="ctm-head-title">
            <img src={`${PF}icon-person.svg`} width={20} height={20} alt="" aria-hidden />
            <h2 id="ctm-title">
              {booking ? (
                booking.title
              ) : title ? (
                <>
                  <span className="ctm-title-desk">Traveller Details</span>
                  <span className="ctm-title-mob">{title}</span>
                </>
              ) : (
                "Traveller Details"
              )}
            </h2>
          </div>
          <button type="button" className="ctm-close" aria-label="Close" onClick={onClose}>
            <img src={`${M}icon-close.svg`} width={30} height={30} alt="" aria-hidden />
          </button>
        </div>

        {booking ? (
          <>
            {/* Saved co-traveller picker (Figma 11417:9898) — only when the
                account has saved travellers; "+ Add New Traveller" starts blank. */}
            {booking.saved.length > 0 && (
              <div className={`ctm-field ctm-field--select ctm-picker${pickedId ? " ctm-field--filled" : ""}`}>
                <button
                  type="button"
                  id="ctm-pick"
                  className="ctm-input ctm-select ctm-picker-btn"
                  aria-haspopup="listbox"
                  aria-expanded={pickerOpen}
                  onClick={() => setPickerOpen((v) => !v)}
                >
                  {pickedId === NEW
                    ? "Add New Traveller"
                    : pickedId
                      ? [d.firstName, d.middleName, d.lastName].filter(Boolean).join(" ") || "Select Traveller"
                      : <span className="ctm-picker-ph">Select Traveller</span>}
                </button>
                <img className="ctm-trailing ctm-arrow" src={`${PF}icon-dropdown.svg`} width={24} height={24} alt="" aria-hidden />
                {pickerOpen && (
                  <ul className="ctm-picker-list" role="listbox" aria-label="Saved travellers">
                    {booking.saved.map((t) => (
                      <li key={t.id} role="option" aria-selected={pickedId === t.id}>
                        <button type="button" onClick={() => pick(t.id)}>{savedTravellerLabel(t)}</button>
                      </li>
                    ))}
                    <li role="option" aria-selected={pickedId === NEW}>
                      <button type="button" onClick={() => pick(NEW)}>+ Add New Traveller</button>
                    </li>
                  </ul>
                )}
              </div>
            )}
            {booking.showSelf ? (
              <label className="ctm-self">
                <input
                  type="checkbox"
                  className="ctm-self-input"
                  checked={!!d.isSelf}
                  onChange={() => setD((p) => ({ ...p, isSelf: !p.isSelf, isPrimary: !p.isSelf }))}
                />
                <img
                  className="ctm-self-box"
                  src={d.isSelf ? CHECKED : `${BT}form-checkbox.svg`}
                  width={20}
                  height={20}
                  alt=""
                  aria-hidden
                />
                <span className="ctm-self-text">
                  <span className="ctm-self-title">Mark These Details As Yours.</span>
                  <span className="ctm-self-note">You will be the primary traveller and receive all the booking details.</span>
                </span>
              </label>
            ) : booking.showPrimary !== false && (
            <label className="ctm-self">
              <input
                type="checkbox"
                className="ctm-self-input"
                checked={!!d.isPrimary}
                onChange={() => set("isPrimary", !d.isPrimary)}
              />
              <img
                className="ctm-self-box"
                src={d.isPrimary ? CHECKED : `${BT}form-checkbox.svg`}
                width={20}
                height={20}
                alt=""
                aria-hidden
              />
              <span className="ctm-self-text">
                <span className="ctm-self-title">Mark As Primary Traveller.</span>
                <span className="ctm-self-note">All the booking details will be shared with this traveller.</span>
              </span>
            </label>
            )}
          </>
        ) : (
          <label className="ctm-self">
            <input type="checkbox" className="ctm-self-input" checked={d.isSelf} onChange={toggleSelf} />
            <img
              className="ctm-self-box"
              src={d.isSelf ? CHECKED : `${M}checkbox.svg`}
              width={20}
              height={20}
              alt=""
              aria-hidden
            />
            <span className="ctm-self-text">
              <span className="ctm-self-title">Mark As Self.</span>
              <span className="ctm-self-note">
                Mark if details belong to you and you are the owner of this account.
              </span>
            </span>
          </label>
        )}

        <div className="ctm-divider" aria-hidden />

        <div className="ctm-fields">
          <div className="ctm-row ctm-row--3">
            <Field id="ctm-fn" label="First Name*" value={d.firstName} onChange={(v) => set("firstName", v)} error={errors.firstName} autoFocus />
            <Field id="ctm-mn" label="Middle Name" value={d.middleName} onChange={(v) => set("middleName", v)} />
            <Field id="ctm-ln" label="Last Name" value={d.lastName} onChange={(v) => set("lastName", v)} />
          </div>

          <div className="ctm-row ctm-row--3">
            <SelectField
              id="ctm-gender"
              label="Gender*"
              value={lockedGender(booking) ?? d.gender}
              options={GENDERS}
              onChange={(v) => set("gender", v)}
              error={errors.gender}
              disabled={!!lockedGender(booking)}
            />
            <SelectField id="ctm-nat" label="Nationality" value={d.nationality} options={NATIONALITIES} onChange={(v) => set("nationality", v)} />
            <div className={`ctm-field ctm-field--date${d.dob ? " ctm-field--filled" : ""}${errors.dob ? " ctm-field--error" : ""}`}>
              <input
                ref={dobRef}
                id="ctm-dob"
                className="ctm-input ctm-date"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={d.dob}
                aria-invalid={!!errors.dob}
                onChange={(e) => set("dob", e.target.value)}
              />
              <label htmlFor="ctm-dob" className="ctm-label">
                Date Of Birth*
              </label>
              <button
                type="button"
                className="ctm-trailing ctm-cal"
                aria-label="Open calendar"
                onClick={() => {
                  const el = dobRef.current;
                  if (!el) return;
                  el.focus();
                  try {
                    el.showPicker?.();
                  } catch {
                    /* showPicker needs a user gesture in some browsers */
                  }
                }}
              >
                <img src={`${M}icon-calendar.svg`} width={20} height={20} alt="" aria-hidden />
              </button>
              {errors.dob && <p className="ctm-error">{errors.dob}</p>}
            </div>
          </div>

          <Field id="ctm-email" label="Email Address*" type="email" inputMode="email" value={d.email} onChange={(v) => set("email", v)} error={errors.email} />

          <div className="ctm-row ctm-row--phones">
            <div className="ctm-phone">
              <SelectField id="ctm-cc" label="Country Code" value={d.countryCode} options={Object.keys(COUNTRY_CODES)} labels={COUNTRY_CODES} onChange={(v) => set("countryCode", v)} compact />
              <Field
                id="ctm-wa"
                label="WhatsApp Number*"
                inputMode="tel"
                value={d.whatsapp}
                onChange={(v) => set("whatsapp", digits(v))}
                error={errors.whatsapp}
                trailing={
                  verified ? (
                    <img src={`${M}icon-verified.svg`} width={16} height={16} alt="Valid number" />
                  ) : undefined
                }
              />
            </div>
            <div className="ctm-phone">
              <SelectField id="ctm-acc" label="Country Code" value={d.altCountryCode} options={Object.keys(COUNTRY_CODES)} labels={COUNTRY_CODES} onChange={(v) => set("altCountryCode", v)} compact />
              <Field
                id="ctm-alt"
                label="Alternate Number (optional)"
                inputMode="tel"
                value={d.altPhone}
                onChange={(v) => set("altPhone", digits(v))}
                error={errors.altPhone}
              />
            </div>
          </div>
        </div>

        {booking && (
          <>
            {(booking.transportOptions.length > 0 || booking.flightOptions.length > 0) && (
              <>
                <div className="ctm-divider" aria-hidden />
                <div className="ctm-row ctm-row--2 ctm-row--services">
                  {booking.transportOptions.length > 0 && (
                    <SelectField id="ctm-transport" label="Transport" value={d.transport ?? ""} options={booking.transportOptions} onChange={(v) => set("transport", v)} />
                  )}
                  {booking.flightOptions.length > 0 && (
                    <SelectField id="ctm-flight" label="Flight" value={d.flight ?? ""} options={booking.flightOptions} onChange={(v) => set("flight", v)} />
                  )}
                </div>
              </>
            )}

            <div className="ctm-divider" aria-hidden />
            <div className="ctm-docs">
              {docs.id && (
              <section className="ctm-doc">
                <p className="ctm-doc-title">Identification Proof</p>
                <div className="ctm-row ctm-row--2 ctm-row--tight ctm-row--id">
                  <SelectField id="ctm-idtype" label={`Government Issued ID${req}`} value={d.idType ?? ""} options={ID_TYPES} onChange={(v) => set("idType", v)} placeholder="Select a Government Issued ID" error={errors.idType} />
                  <Field id="ctm-idno" label={`ID Number${req}`} value={d.idNumber ?? ""} onChange={(v) => set("idNumber", v)} error={errors.idNumber} />
                </div>
              </section>
              )}

              {docs.pan && (
              <section className="ctm-doc">
                <p className="ctm-doc-title">PAN Card</p>
                <p className="ctm-note">
                  <img src={`${BT}icon-info.svg`} width={16} height={16} alt="" aria-hidden />
                  TCS will be split among all PAN provided.
                </p>
                <Field id="ctm-pan" label={`PAN Number${req}`} value={d.pan ?? ""} onChange={(v) => set("pan", v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10))} error={errors.pan} />
              </section>
              )}

              {docs.passport && (
              <section className="ctm-doc">
                <p className="ctm-doc-title">Passport</p>
                <p className="ctm-note">
                  <img src={`${BT}icon-info.svg`} width={16} height={16} alt="" aria-hidden />
                  Minimum passport validity upto {booking.passportMinLabel}.
                </p>
                <div className="ctm-row ctm-row--2 ctm-row--tight ctm-row--passport">
                  <Field id="ctm-ppno" label={`Passport Number${req}`} value={d.passportNo ?? ""} onChange={(v) => set("passportNo", v.toUpperCase())} error={errors.passportNo} />
                  <div className={`ctm-field ctm-field--date${d.passportValid ? " ctm-field--filled" : ""}${errors.passportValid ? " ctm-field--error" : ""}`}>
                    <input
                      ref={validRef}
                      id="ctm-ppvalid"
                      className="ctm-input ctm-date"
                      type="date"
                      min={booking.passportMinDate}
                      value={d.passportValid ?? ""}
                      aria-invalid={!!errors.passportValid}
                      onChange={(e) => set("passportValid", e.target.value)}
                    />
                    <label htmlFor="ctm-ppvalid" className="ctm-label">{`Valid Upto${req}`}</label>
                    <button type="button" className="ctm-trailing ctm-cal" aria-label="Open calendar" onClick={() => openPicker(validRef.current)}>
                      <img src={`${M}icon-calendar.svg`} width={20} height={20} alt="" aria-hidden />
                    </button>
                    {errors.passportValid && <p className="ctm-error">{errors.passportValid}</p>}
                  </div>
                </div>
                <div className={`ctm-upload${d.passportFile ? " ctm-upload--done" : ""}${errors.passportFile ? " ctm-upload--error" : ""}`}>
                  <input
                    ref={fileRef}
                    id="ctm-ppfile"
                    className="ctm-upload-input"
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => set("passportFile", e.target.files?.[0]?.name ?? "")}
                  />
                  <label htmlFor="ctm-ppfile" className="ctm-upload-label">
                    <span>{d.passportFile || `Upload Passport Front${docs.required || booking.passportRequired ? "*" : ""}`}</span>
                    <img src={`${BT}icon-upload.svg`} width={20} height={20} alt="" aria-hidden />
                  </label>
                  {errors.passportFile && <p className="ctm-error">{errors.passportFile}</p>}
                </div>
              </section>
              )}
            </div>
          </>
        )}

        <div className="ctm-actions">
          <button type="button" className="ctm-btn ctm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ctm-btn ctm-btn--primary">
            Save Details
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
