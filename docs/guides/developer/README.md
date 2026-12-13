# Developer Guide

Local setup, verification, and contribution workflow.

See `DOCUMENTATION_SPEC.md` section 2.

## Online debugging against a deployed environment

`pnpm prod` runs a local, live-reloading client against the already deployed
`cloud.production` environment (client dev tooling only; no gateway, worker,
database, build, or deploy step). The command, the selected-edge rule, the
per-runtime local runners, the transport modes, and the credential posture are
normative in [the online dev contract](../../online-dev-contract.md).

```bash
pnpm prod --dry-run                    # print the resolved plan, start nothing
pnpm prod --architecture pc            # PC renderer, cloud style
pnpm prod --architecture h5
pnpm prod --architecture flutter --device chrome
pnpm prod --same-origin-fanout         # fallback when the edge cannot allow a workstation origin
pnpm stop                              # reclaim the recorded session
```
