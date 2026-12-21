import { z } from 'zod';
import { isLicenceAllowed } from './spdx.ts';

const policySchema = z.strictObject({
  allowed: z.array(z.string().min(1)).min(1),
  allowedExceptions: z.array(z.string().min(1)),
  overrides: z.array(
    z.strictObject({
      package: z.string().min(1),
      version: z.string().min(1),
      /** The licence string exactly as pnpm reports it. */
      licence: z.string().min(1),
      justification: z.string().trim().min(1),
    }),
  ),
  /** Parts compiled into a package's binary, named as in docs/THIRD_PARTY.md. */
  components: z.array(
    z.strictObject({
      component: z.string().min(1),
      licence: z.string().min(1),
      /** File with the text that grants the rights. */
      evidence: z.string().min(1),
      justification: z.string().trim().min(1),
    }),
  ),
});

export type PolicyFile = z.infer<typeof policySchema>;

/** Output of "pnpm licenses list --json": packages grouped by licence string. */
export type PnpmLicences = Record<string, { name: string; versions: string[] }[]>;

export interface Violation {
  name: string;
  version: string;
  licence: string;
}

export function parsePolicy(input: unknown): PolicyFile {
  return policySchema.parse(input);
}

export function findViolations(report: PnpmLicences, policy: PolicyFile): Violation[] {
  return Object.entries(report)
    .filter(([licence]) => !isLicenceAllowed(licence, policy))
    .flatMap(([licence, packages]) =>
      packages.flatMap(({ name, versions }) =>
        versions.map((version) => ({ name, version, licence })),
      ),
    )
    .filter(
      ({ name, version, licence }) =>
        !policy.overrides.some(
          (item) => item.package === name && item.version === version && item.licence === licence,
        ),
    );
}
