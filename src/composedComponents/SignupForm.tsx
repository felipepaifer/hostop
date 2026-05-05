"use client";

import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { AuthHandler } from "@/handlers/AuthHandler";

export function SignupForm() {
  const router = useRouter();
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const result = await AuthHandler.signUp({
        email,
        password,
        organizationName,
      });
      if (result.needsEmailConfirmation) {
        setInfo(
          "Account created. Check your email to confirm and then sign in.",
        );
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack component="form" gap={2.5} onSubmit={handleSubmit}>
      {error && <Alert severity="error">{error}</Alert>}
      {info && <Alert severity="success">{info}</Alert>}
      <TextField
        size="medium"
        label="Organization name"
        placeholder="Acme Hospitality"
        value={organizationName}
        onChange={(e) => setOrganizationName(e.target.value)}
        helperText="Optional. Defaults to a workspace based on your email."
      />
      <TextField
        size="medium"
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <TextField
        size="medium"
        label="Password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        helperText="At least 6 characters."
        required
      />
      <Button type="submit" loading={loading} size="large" sx={{ mt: 0.5, py: 1.25 }}>
        Create account
      </Button>
    </Stack>
  );
}
