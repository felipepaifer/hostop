import Typography from "@mui/material/Typography";
import Link from "next/link";
import { colorPalette } from "@/assets/colorPalette";
import { AuthSplitLayout } from "@/composedComponents/AuthSplitLayout";
import { SignupForm } from "@/composedComponents/SignupForm";

export const metadata = {
  title: "Create account · HostOp",
};

export default function SignupPage() {
  return (
    <AuthSplitLayout
      title="Create your workspace"
      subtitle="Start tracking reservations across all your channels."
      footer={
        <Typography variant="body2" sx={{ color: colorPalette.text.secondary }}>
          Already have an account?{" "}
          <Link
            href="/login"
            style={{ color: colorPalette.primary.main, fontWeight: 600 }}
          >
            Sign in
          </Link>
        </Typography>
      }
    >
      <SignupForm />
    </AuthSplitLayout>
  );
}
