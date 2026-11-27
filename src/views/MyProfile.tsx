import { useState, type ReactNode } from "react";
import EndMark from "@/components/ui/EndMark";
import CtaButton from "@/components/ui/CtaButton";
import MobileAccountHeader from "@/components/MobileAccountHeader";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useAuth } from "@/context/AuthContext";
import DesktopProfile from "@/components/desktop/DesktopProfile";
import "./MyProfile.css";

/* Assets — exact matches of the Figma exports (10059:19433). */
const PF = "/figma/desktop-profile-form/";
const ICON = {
  email: `${PF}icon-email.svg`,
  close: `${PF}icon-close.svg`,
  person: `${PF}icon-person.svg`,
  dropdown: `${PF}icon-dropdown.svg`,
  verified: `${PF}icon-verified.svg`,
  edit: "/figma/account/icon-edit.svg",
};

const COUNTRY_CODES = ["+91"];

type Form = {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  waCode: string;
  whatsapp: string;
  altCode: string;
  altPhone: string;
};

function initialForm(name?: string): Form {
  const [first = "Shivam", ...rest] = (name ?? "Shivam Trivedi").trim().split(/\s+/);
  return {
    firstName: first,
    middleName: rest.length > 1 ? rest.slice(0, -1).join(" ") : "",
    lastName: rest.length ? rest[rest.length - 1] : "",
    email: "",
    waCode: "+91",
    whatsapp: "9401269681",
    altCode: "+91",
    altPhone: "",
  };
}

/** Outlined 56px field; the label sits inside as a placeholder until the
 *  field has a value, then floats on the top border (Figma 11835:13561). */
function Field({
  id, label, value, onChange, type = "text", inputMode, trailing,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  type?: string; inputMode?: "tel" | "email" | "text"; trailing?: ReactNode;
}) {
  const filled = value.length > 0;
  return (
    <div className={`mprf-field${filled ? " mprf-field--filled" : ""}`}>
      <input
        id={id}
        className="mprf-input"
        type={type}
        inputMode={inputMode}
        value={value}
        placeholder={label}
        onChange={(e) => onChange(e.target.value)}
      />
      {trailing}
      {filled && <label htmlFor={id} className="mprf-label">{label}</label>}
    </div>
  );
}

/** Dropdown field with the lets-icons arrow (Figma 11835:13573). */
function Select({
  id, label, value, options, onChange, placeholder, display, className,
}: {
  id: string; label: string; value: string; options: string[]; onChange: (v: string) => void;
  placeholder?: string; display?: (v: string) => string; className?: string;
}) {
  const filled = value.length > 0;
  return (
    <div className={`mprf-field mprf-field--select${filled ? " mprf-field--filled" : ""}${className ? ` ${className}` : ""}`}>
      <select
        id={id}
        className={`mprf-input mprf-select${filled ? "" : " mprf-select--empty"}`}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
      >
        {!filled && <option value="" disabled>{placeholder ?? label}</option>}
        {options.map((o) => (
          <option key={o} value={o}>{display ? display(o) : o}</option>
        ))}
      </select>
      <img className="mprf-trailing" src={ICON.dropdown} width={24} height={24} alt="" aria-hidden />
      {filled && <label htmlFor={id} className="mprf-label">{label}</label>}
    </div>
  );
}

/** Country code + number (Figma 11835:13595). The verified tick follows the
 *  number itself, so the input is sized to its digits. */
function PhoneRow({
  idPrefix, label, code, onCode, value, onChange, verified,
}: {
  idPrefix: string; label: string; code: string; onCode: (v: string) => void;
  value: string; onChange: (v: string) => void; verified?: boolean;
}) {
  const filled = value.length > 0;
  return (
    <div className="mprf-phone">
      <Select
        id={`${idPrefix}-code`}
        label="Country Code"
        value={code}
        options={COUNTRY_CODES}
        onChange={onCode}
        display={(c) => `IN ${c}`}
        className="mprf-field--code"
      />
      <div className={`mprf-field mprf-field--number${filled ? " mprf-field--filled" : ""}`}>
        <label className="mprf-number" htmlFor={`${idPrefix}-num`}>
          <input
            id={`${idPrefix}-num`}
            className="mprf-input"
            type="tel"
            inputMode="tel"
            value={value}
            placeholder={label}
            style={filled && verified ? { width: `${value.length}ch`, flex: "none" } : undefined}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 15))}
          />
          {filled && verified && (
            <img src={ICON.verified} width={16} height={16} alt="Verified" className="mprf-verified" />
          )}
        </label>
        {filled && <label htmlFor={`${idPrefix}-num`} className="mprf-label mprf-label--number">{label}</label>}
      </div>
    </div>
  );
}

export interface MyProfileViewProps {
  onBack: () => void;
}

/** Mobile "Account / Profile" page — Figma 10059:19433. Per today's decisions
 *  the form drops Gender, Date of Birth, meal preferences and the address
 *  block; names share one row and Email comes before the phone numbers. */
export function MyProfileView({ onBack }: MyProfileViewProps) {
  const isDesktop = useIsDesktop();
  const { user } = useAuth();
  const [form, setForm] = useState<Form>(() => initialForm(user?.name));
  const [bannerVisible, setBannerVisible] = useState(true);

  const set = (key: keyof Form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  // Desktop uses the two-column profile page (Figma 3996:11227).
  if (isDesktop) return <DesktopProfile />;

  const displayName = user?.name ?? "Shivam Trivedi";

  return (
    <div className="mprf-page">
      <MobileAccountHeader title="Account / Profile" onBack={onBack} />

      <div className="mprf-content">
        {/* Avatar + greeting (10059:19435) */}
        <div className="mprf-user">
          <div className="mprf-avatar">
            <span className="mprf-avatar-initial">{displayName.charAt(0).toUpperCase()}</span>
          </div>
          <p className="mprf-name">Hi! {displayName}</p>
        </div>

        {/* Email confirmation (10059:19439) */}
        {bannerVisible && (
          <section className="mprf-banner" aria-label="Confirm your email address">
            <div className="mprf-banner-row">
              <img src={ICON.email} width={20} height={22.5} alt="" aria-hidden className="mprf-banner-icon" />
              <div className="mprf-banner-text">
                <p className="mprf-banner-title">Confirm your email address</p>
                <p className="mprf-banner-sub">We&rsquo;ll send a code to your inbox.</p>
              </div>
              <button className="mprf-banner-close" type="button" onClick={() => setBannerVisible(false)} aria-label="Dismiss">
                <img src={ICON.close} width={18} height={19.862} alt="" aria-hidden />
              </button>
            </div>
            <button className="mprf-banner-btn" type="button">Confirm email</button>
          </section>
        )}

        {/* Profile details form (11835:13691) */}
        <form className="mprf-form" onSubmit={(e) => e.preventDefault()}>
          <div className="mprf-section-head">
            <span className="mprf-section-title">
              <img src={ICON.person} width={20} height={20} alt="" aria-hidden />
              Personal Information
            </span>
            <button className="mprf-edit" type="button" aria-label="Edit personal information">
              <img src={ICON.edit} width={24} height={24} alt="" aria-hidden />
            </button>
          </div>

          <div className="mprf-fields">
            <div className="mprf-row mprf-row--3">
              <Field id="mprf-fn" label="First Name*" value={form.firstName} onChange={set("firstName")} />
              <Field id="mprf-mn" label="Middle Name" value={form.middleName} onChange={set("middleName")} />
              <Field id="mprf-ln" label="Last Name" value={form.lastName} onChange={set("lastName")} />
            </div>
            <Field id="mprf-email" label="Email Address*" type="email" inputMode="email" value={form.email} onChange={set("email")} />
            <div className="mprf-phones">
              <PhoneRow
                idPrefix="mprf-wa"
                label="WhatsApp Number*"
                code={form.waCode}
                onCode={set("waCode")}
                value={form.whatsapp}
                onChange={set("whatsapp")}
                verified
              />
              <PhoneRow
                idPrefix="mprf-alt"
                label="Alternate Number (optional)"
                code={form.altCode}
                onCode={set("altCode")}
                value={form.altPhone}
                onChange={set("altPhone")}
              />
            </div>
          </div>

        </form>

        <CtaButton className="mprf-save" type="button">Save Details</CtaButton>
      </div>
      <EndMark variant="mobile" />
    </div>
  );
}
