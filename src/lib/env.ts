function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function epBaseUrl(): string {
  const host = required("EPCC_ENDPOINT_URL", process.env.EPCC_ENDPOINT_URL);
  return host.startsWith("http") ? host : `https://${host}`;
}

export function epClientId(): string | undefined {
  return process.env.EPCC_CLIENT_ID || undefined;
}

export function epDefaultPasswordProfileId(): string | undefined {
  return process.env.EPCC_PASSWORD_PROFILE_ID || undefined;
}
