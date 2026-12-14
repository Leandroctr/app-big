import "server-only";

// Operational release requires a separate reviewed change. Installing the RPCs cannot enable sends.
export function collectiveEnabled(): boolean {
  return false;
}
