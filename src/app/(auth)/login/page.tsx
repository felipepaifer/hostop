import Typography from "@mui/material/Typography";
import Link from "next/link";
import { Suspense } from "react";
import { colorPalette } from "@/assets/colorPalette";
import { AuthSplitLayout } from "@/composedComponents/AuthSplitLayout";
import { LoginForm } from "@/composedComponents/LoginForm";

export const metadata = {
  title: "Sign in · HostOp",
};

export default function LoginPage() {
  return (
    <AuthSplitLayout
      title="Welcome back"
      subtitle="Sign in to your HostOp workspace."
      footer={
        <Typography variant="body2" sx={{ color: colorPalette.text.secondary }}>
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            style={{ color: colorPalette.primary.main, fontWeight: 600 }}
          >
            Create one
          </Link>
        </Typography>
      }
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthSplitLayout>
  );
}
