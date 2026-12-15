"use client";

import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

interface PhoneNumberInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  state?: "error" | "success";
}

export function PhoneNumberInput({
  id = "phone",
  value,
  onChange,
  onBlur,
  placeholder = "1712-345678",
  state,
}: PhoneNumberInputProps) {
  const wrapperClass =
    state === "error"
      ? "vestra-phone-input vestra-phone-input--error"
      : state === "success"
        ? "vestra-phone-input vestra-phone-input--success"
        : "vestra-phone-input";

  return (
    <div className={wrapperClass}>
      <PhoneInput
        id={id}
        international
        defaultCountry="BD"
        countryCallingCodeEditable={false}
        value={value || undefined}
        onChange={(val) => onChange(val ?? "")}
        onBlur={onBlur}
        placeholder={placeholder}
        className="vestra-phone-inner"
        numberInputProps={{
          className: "vestra-phone-number-field",
          autoComplete: "tel",
        }}
      />
    </div>
  );
}
