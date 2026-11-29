# Content checkpoints

One file per author group: `docs/checkpoints/<first-module-id>.md`. Each lists, per module:

- **Status** (complete / partial / not started)
- **Completed lessons** (id — title) and the sub-file they live in
- **Pending** topics/lessons from docs/SPEC.md still to write
- **Resume from**: the exact next lesson to write and which file it goes into
- **Validation**: last result of `npx tsx scripts/validate.ts <ids>`

Rules for a valid checkpoint: every module file loads (`npx tsx scripts/status.ts` shows no LOAD ERROR),
no half-written lesson is left in a file (cut back to the last complete lesson), aggregators import only existing files.
To resume after a limit reset: read docs/RESUME.md, then your checkpoint file, then continue at "Resume from".
