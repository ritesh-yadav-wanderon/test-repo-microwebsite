import type { CoTravellerData } from "@/components/CoTravellerSheet";

const D = "/figma/desktop-booking-detail/";

/** Personal fields every traveller form requires before saving. */
export const TRAVELLER_REQUIRED: (keyof CoTravellerData)[] = [
  "firstName",
  "gender",
  "dob",
  "whatsapp",
  "email",
  "addr1",
  "country",
  "pincode",
  "city",
  "stateName",
];

export const EMPTY_TRAVELLER: CoTravellerData = {
  firstName: "",
  middleName: "",
  lastName: "",
  gender: "",
  dob: "",
  whatsapp: "",
  altNumber: "",
  email: "",
  addr1: "",
  addr2: "",
  country: "",
  pincode: "",
  city: "",
  stateName: "",
  aadhaar: "",
  passportNo: "",
  passportValid: "",
};

/** Keys missing from a traveller form (`extra` adds KYC-only keys). */
export function missingTravellerFields(
  form: CoTravellerData,
  extra: (keyof CoTravellerData)[] = [],
): Set<string> {
  return new Set([...TRAVELLER_REQUIRED, ...extra].filter((k) => !form[k]?.trim()));
}

export function travellerName(t: CoTravellerData): string {
  return [t.firstName, t.middleName, t.lastName].filter(Boolean).join(" ");
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: boolean;
  type?: string;
  inputMode?: "tel" | "numeric" | "email" | "text";
  placeholder?: string;
  /** Hide the outlined label once the field is filled (address lines). */
  hideLabelWhenFilled?: boolean;
  icon?: React.ReactNode;
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  inputMode,
  placeholder,
  hideLabelWhenFilled,
  icon,
}: FieldProps) {
  const cls = [
    "dmbf-field",
    placeholder ? "dmbf-field--fixed" : "",
    hideLabelWhenFilled && value ? "dmbf-field--bare" : "",
    icon ? "dmbf-field--icon" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cls}>
      <input
        id={id}
        className={`dmbf-input${error ? " dmbf-input--error" : ""}`}
        type={type}
        inputMode={inputMode}
        placeholder={placeholder ?? " "}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <label htmlFor={id} className="dmbf-label">
        {label}
      </label>
      {icon && (
        <span className="dmbf-icon" aria-hidden>
          {icon}
        </span>
      )}
    </div>
  );
}

interface TravellerFormProps {
  /** id prefix — keeps ids unique when several forms are mounted. */
  idPrefix: string;
  value: CoTravellerData;
  onChange: (next: CoTravellerData) => void;
  errors: Set<string>;
  /** Primary-traveller KYC adds Aadhaar + passport fields. */
  withIdentity?: boolean;
  onCancel: () => void;
  onSave: () => void;
}

/** Editable traveller form (Figma 11029:76706) — used for co-travellers and
 *  for editing the primary traveller's KYC. */
export default function TravellerForm({
  idPrefix,
  value,
  onChange,
  errors,
  withIdentity,
  onCancel,
  onSave,
}: TravellerFormProps) {
  const set = (key: keyof CoTravellerData) => (v: string) => onChange({ ...value, [key]: v });
  const f = (key: keyof CoTravellerData, label: string, extra: Partial<FieldProps> = {}) => (
    <Field
      id={`${idPrefix}-${key}`}
      label={label}
      value={value[key]}
      onChange={set(key)}
      error={errors.has(key)}
      {...extra}
    />
  );

  return (
    <>
      <div className="dmbf">
        <div className="dmbf-row2">
          {f("firstName", "First Name*")}
          {f("middleName", "Middle Name")}
        </div>
        {f("lastName", "Last Name")}
        <div className="dmbf-row2">
          <div className="dmbf-field dmbf-field--icon">
            <select
              id={`${idPrefix}-gender`}
              className={`dmbf-input dmbf-select${errors.has("gender") ? " dmbf-input--error" : ""}`}
              value={value.gender}
              onChange={(e) => set("gender")(e.target.value)}
              required
            >
              <option value="" disabled hidden></option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
            <label htmlFor={`${idPrefix}-gender`} className="dmbf-label">
              Gender*
            </label>
            <span className="dmbf-icon" aria-hidden>
              <img src={`${D}icon-arrow-drop.svg`} width={24} height={24} alt="" />
            </span>
          </div>
          {f("dob", "Date Of Birth*", {
            placeholder: "DD-MM-YYYY",
            icon: <img src={`${D}icon-calendar-field.svg`} width={16} height={16} alt="" />,
          })}
        </div>
        <div className="dmbf-phone">
          <button className="dmbf-code" type="button" aria-label="Country code">
            <span>IN +91</span>
            <img src={`${D}icon-chevron-down.svg`} width={8} height={6} alt="" aria-hidden />
          </button>
          <div className="dmbf-grow">
            {f("whatsapp", "WhatsApp Number*", {
              inputMode: "tel",
              icon: (
                <>
                  {/^\d{10}$/.test(value.whatsapp) && (
                    <img className="dmbf-verified" src={`${D}icon-verified.svg`} width={16} height={16} alt="" />
                  )}
                  <img src={`${D}icon-arrow-drop.svg`} width={24} height={24} alt="" />
                </>
              ),
            })}
          </div>
        </div>
        <div className="dmbf-phone">
          <button className="dmbf-code" type="button" aria-label="Country code">
            <span>IN +91</span>
            <img src={`${D}icon-chevron-down.svg`} width={8} height={6} alt="" aria-hidden />
          </button>
          <div className="dmbf-grow">{f("altNumber", "Alternate Number (optional)", { inputMode: "tel" })}</div>
        </div>
        {f("email", "Email address*", { type: "email", inputMode: "email" })}
        <div className="dmbf-group">
          {f("addr1", "Address Line 1*", { hideLabelWhenFilled: true })}
          <p className="dmbf-hint">
            <img src={`${D}icon-info.svg`} width={13} height={13} alt="" aria-hidden />
            <span>Address is required for invoice generation.</span>
          </p>
        </div>
        {f("addr2", "Address Line 2", { hideLabelWhenFilled: true })}
        <div className="dmbf-row2">
          {f("country", "Country*")}
          {f("pincode", "Pin Code*", { inputMode: "numeric" })}
        </div>
        <div className="dmbf-row2">
          {f("city", "City*")}
          {f("stateName", "State*")}
        </div>
        {withIdentity && (
          <>
            {f("aadhaar", "Aadhaar Number*", { inputMode: "numeric" })}
            <div className="dmbf-row2">
              {f("passportNo", "Passport Number*")}
              {f("passportValid", "Passport Valid Upto", { placeholder: "DD-MM-YYYY" })}
            </div>
          </>
        )}
      </div>

      {errors.size > 0 && (
        <p className="dmbf-error" role="alert">
          Please fill the highlighted required fields.
        </p>
      )}

      <div className="dmbf-cta">
        <button className="dmbf-cancel" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="dmbf-save" type="button" onClick={onSave}>
          Save Details
        </button>
      </div>
    </>
  );
}
