"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MuiTextField, {
  type TextFieldProps as MuiTextFieldProps,
} from "@mui/material/TextField";
import { forwardRef, useId } from "react";
import { colorPalette } from "@/assets/colorPalette";

export type TextFieldProps = MuiTextFieldProps;

/**
 * Stacked text field: a plain text label sits **above** an outlined input
 * (no floating / notched label).
 *
 * - Renders the `label` as its own `<label htmlFor>` element so it stays
 *   accessible. Required fields get a red asterisk after the label.
 * - Renders `helperText` below the input as plain caption text.
 * - The MUI `<TextField>` underneath is rendered with **no label**, so its
 *   outlined border is a clean rectangle (no legend gap).
 * - Defaults to `size="medium"` for a comfortable form control height; pass
 *   `size="small"` per-instance for compact filter rows / toolbars.
 */
export const TextField = forwardRef<HTMLDivElement, TextFieldProps>(
  function TextField(props, ref) {
    const {
      label,
      helperText,
      required,
      error,
      id: idProp,
      size = "medium",
      ...rest
    } = props;
    const reactId = useId();
    const id = idProp ?? `tf-${reactId}`;

    return (
      <Stack gap={0.75} sx={{ width: rest.fullWidth === false ? "auto" : "100%" }}>
        {label && (
          <Typography
            component="label"
            htmlFor={id}
            variant="body2"
            sx={{
              fontWeight: 500,
              fontSize: 13,
              lineHeight: 1.3,
              color: error ? colorPalette.danger.main : colorPalette.text.primary,
            }}
          >
            {label}
            {required && (
              <Box
                component="span"
                aria-hidden
                sx={{ color: colorPalette.danger.main, ml: 0.25 }}
              >
                *
              </Box>
            )}
          </Typography>
        )}
        <MuiTextField
          ref={ref}
          id={id}
          variant="outlined"
          size={size}
          required={required}
          error={error}
          {...rest}
        />
        {helperText && (
          <Typography
            variant="caption"
            sx={{
              color: error ? colorPalette.danger.main : colorPalette.text.secondary,
              lineHeight: 1.4,
            }}
          >
            {helperText}
          </Typography>
        )}
      </Stack>
    );
  },
);
