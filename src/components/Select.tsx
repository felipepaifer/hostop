"use client";

import MenuItem from "@mui/material/MenuItem";
import { TextField, type TextFieldProps } from "./TextField";

export interface SelectOption<TValue extends string = string> {
  value: TValue;
  label: string;
}

export interface SelectProps<TValue extends string = string>
  extends Omit<TextFieldProps, "select" | "onChange" | "value"> {
  value: TValue | "";
  onChange: (value: TValue | "") => void;
  options: SelectOption<TValue>[];
  placeholder?: string;
  emptyLabel?: string;
}

/**
 * Stacked select. Inherits the label-above-input pattern from our base
 * `TextField`; the consumer just supplies `options` + `value`/`onChange`.
 */
export function Select<TValue extends string = string>({
  value,
  onChange,
  options,
  placeholder,
  emptyLabel,
  ...rest
}: SelectProps<TValue>) {
  return (
    <TextField
      select
      value={value}
      onChange={(e) => onChange(e.target.value as TValue | "")}
      SelectProps={{
        displayEmpty: Boolean(placeholder || emptyLabel),
      }}
      {...rest}
    >
      {(placeholder || emptyLabel) && (
        <MenuItem value="">
          <em>{emptyLabel ?? placeholder}</em>
        </MenuItem>
      )}
      {options.map((opt) => (
        <MenuItem key={opt.value} value={opt.value}>
          {opt.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
