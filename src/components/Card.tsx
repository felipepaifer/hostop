"use client";

import MuiCard, { type CardProps as MuiCardProps } from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardHeader from "@mui/material/CardHeader";
import { type ReactNode } from "react";

export interface CardProps extends Omit<MuiCardProps, "title"> {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  contentSx?: object;
}

export function Card({
  title,
  subtitle,
  action,
  children,
  contentSx,
  ...rest
}: CardProps) {
  return (
    <MuiCard {...rest}>
      {(title || subtitle || action) && (
        <CardHeader
          title={title}
          subheader={subtitle}
          action={action}
          titleTypographyProps={{ variant: "h4" }}
          subheaderTypographyProps={{ variant: "body2" }}
        />
      )}
      <CardContent sx={contentSx}>{children}</CardContent>
    </MuiCard>
  );
}
