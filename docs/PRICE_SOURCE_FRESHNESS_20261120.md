# Repair stale saved POS prices

The live public API preferred an apparently fresh POS quote, but the local source settings file had last changed at 2026-11-19T14:52:02.861Z. The relay reread that file once per minute and supplied a new observation timestamp each time. Cloudflare was serving HTTP200 and obtaining a different, current configured cloud quote. Hosting/DNS was not the cause observed in this incident.

The relay now reads content and modification time through the same file descriptor, rejects a file changed during the read, and retains the first price observation for identical values across unrelated saves and restarts. A genuine matching live POS notification retains its own timestamp. This does not modify any POS file.

The public price selector and POS precedence stay unchanged. Once the old quote has its actual timestamp, the existing fresh cloud fallback can be selected. Scheduled gold capture also accepts that same already configured cloud quote when POS has no recent valid quote. Cloud capture requires the bound worker, enabled encrypted POS-supplied configuration, all six valid rows, a fresh successful relay snapshot and matching version/identity at the atomic edition write. Failed/disabled/stale/rebound/racing sources cannot create an edition.

Cloud evidence is explicitly `cloud-price-snapshot` / `cloud-relay-pos-config`; it is not labeled a POS upload. Fetch-only times remain labeled `fetched-from-relay`. Local templates validate the frozen snapshot hash before writing or rendering. Existing editions, jobs, media and receipts remain immutable. The three-slot schedule and all publishing consent rules are unchanged.

Acceptance: run relay/API/source-selection/capture/race/local-template and existing schedule/cache/render checks with fixtures; then verify the real website selects a current configured source after an idle-worker reload. A future scheduled publication is not claimed solely from fixture tests. No artificial production edition or off-schedule post is needed for verification.

Validation completed: 91 relevant tests pass, including an actual FFmpeg fixture render, plus the Cloudflare production build and backend TypeScript check. Full-repository TypeScript still reports the pre-existing unchanged Remotion `Root.tsx:7` generic-argument error; that renderer source is outside this repair.

The live idle worker was reloaded through its existing launcher; no running/leased jobs were present. Public API at 2026-11-20T03:26:42Z selected `cloud-shop`, returned HTTP200 and `stale:false`. The installed relay hash is `0d0fde11f41537b3297762a78e40bbe215415ec9f0682b7a2b82b7ff16469802`. POS settings hashes before/after match. The older relay file is retained locally for rollback without copying operational data into the package.
