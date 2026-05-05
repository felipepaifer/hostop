"use client";

import MuiButton, { type ButtonProps as MuiButtonProps } from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import { forwardRef } from "react";

export interface ButtonProps extends MuiButtonProps {
  loading?: boolean;
}

/**
 * Base button. Wraps MUI Button to add a `loading` prop and consistent defaults.
 * No business logic - composedComponents may add it.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { loading = false, disabled, startIcon, children, ...rest },
  ref,
) {
  return (
    <MuiButton
      ref={ref}
      variant="contained"
      color="primary"
      disabled={disabled || loading}
      startIcon={loading ? <CircularProgress size={16} color="inherit" /> : startIcon}
      {...rest}
    >
      {children}
    </MuiButton>
  );
});
