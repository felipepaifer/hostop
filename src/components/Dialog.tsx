"use client";

import MuiDialog, { type DialogProps as MuiDialogProps } from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import { type ReactNode } from "react";

export interface DialogProps extends Omit<MuiDialogProps, "title"> {
  title?: ReactNode;
  actions?: ReactNode;
  onClose?: () => void;
  children: ReactNode;
}

export function Dialog({
  title,
  actions,
  onClose,
  children,
  fullWidth = true,
  maxWidth = "sm",
  ...rest
}: DialogProps) {
  return (
    <MuiDialog
      fullWidth={fullWidth}
      maxWidth={maxWidth}
      onClose={onClose}
      {...rest}
    >
      {title && (
        <DialogTitle sx={{ pr: 6 }}>
          {title}
          {onClose && (
            <IconButton
              aria-label="close"
              onClick={onClose}
              sx={{ position: "absolute", right: 12, top: 12 }}
            >
              <CloseIcon />
            </IconButton>
          )}
        </DialogTitle>
      )}
      <DialogContent dividers={Boolean(title)}>{children}</DialogContent>
      {actions && <DialogActions sx={{ px: 3, py: 2 }}>{actions}</DialogActions>}
    </MuiDialog>
  );
}
