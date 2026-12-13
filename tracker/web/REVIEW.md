# Chronos-1 repository review

Reviewed 2026-12-10 local time. This is a repository and verification-status review.

## Current workspace

| Location | Finding |
| --- | --- |
| `Chronos-1/pcb/` | Active R0P3 KiCad source, custom libraries and an existing Git checkout on `main`. The configured remote is `MonnaDang/Chronos-1` on GitHub. Local HEAD was `41ecad8`. |
| `Chronos-1/ltspice/` | Editable benches, models, run output, plots and results. The ABB report has nominal prototype results and unresolved stability cases. |
| `Chronos-1/fpga/`, `fx2/` | Planning READMEs point to legacy implementations. Bring the reusable interfaces forward when starting Chronos-1-specific sources. |
| `Chronos-1/doc/`, `pcb_archive/` | Reference material and earlier board work. The master overview and FPGA README still describe the previous measurement architecture. |
| Workspace scratch and exports | Contains duplicate project copies, generated tools/output and large exports, including two layout-review ZIP files above 280 MB. |

The active Git checkout has nine pre-existing modified KiCad files. Review that diff separately from the tracker. The repository root for this baseline is the current `pcb/` checkout.

## KiCad checks

The following commands were run against the local working files with KiCad 10.0.5. The reports used the project checks and configured severities.

| Check | Result | Next action |
| --- | --- | --- |
| Schematic ERC | 0 errors and 64 footprint-link warnings. Every warning reports that the configuration does not include `FrequencyAnalyzer_Parts`. | Check the footprint lookup in a clean clone. The project footprint table repeats the nickname three times. Preserve the nickname and rerun ERC after resolving the registration. |
| Board DRC | 436 violations (270 errors and 166 warnings) plus 323 unconnected items. | Synchronize from the schematic before rerouting and clearing board-rule findings. |
| Schematic parity | 452 issues, including 199 net conflicts, 54 missing footprints and 22 extra footprints. | Compare Rev 0.3 footprint assignments and net mapping before applying a schematic-to-PCB update. |

Reproduce from the Git root:

```powershell
kicad-cli sch erc --format json -o "$env:TEMP/chronos-erc.json" Chronos-1.kicad_sch
kicad-cli pcb drc --schematic-parity --format json -o "$env:TEMP/chronos-drc.json" Chronos-1.kicad_pcb
```

This review used existing simulation reports. Circuit simulation, synthesis, bench testing and fabrication sign-off remain open in this review. The ABB report models a 1 V p-p ADC span at a 1 V reference, and the hardware changelist records a programmable reference change to 1.5 V. Reconcile the actual reference circuit and ADC span before reusing modeled code counts or calibration coefficients.

## Proposed Git layout

Keep the existing history. Add the tracker first. Bring sibling workspaces into the same checkout as reviewed source-only additions. A later dedicated move commit can relocate the KiCad files together into `hardware/`, preserving their relative library paths and history. Update tracker evidence links in that move.

```text
Chronos-1/
    hardware/      KiCad project, sheets, board, rules and local libraries
    simulation/    Editable benches, permitted models and selected reports
    fpga/          RTL, constraints, Tcl and simulation sources
    firmware/fx2/  FX2LP source, descriptors and build scripts
    host/          Capture, calibration and measurement tooling
    docs/          Design brief, interfaces, verification and release notes
    tracker/       Static dashboard and versioned status
```

Keep simulation waveforms, Vivado runs, local settings, temporary work and duplicate archives out of source commits. Retain attribution for imported files and check redistribution terms before committing vendor models, datasheets or legacy sources. Review a clean clone and its evidence links before a release.

## Tracker workflow

Open [index.html](index.html) directly in a browser. Filter by status, edit a workstream status or add a working note. Edits persist in that browser where local storage is available. Export `status.js`, replace the checked-in copy and review the diff to share the update through Git. The baseline date scopes browser edits. Bump it when publishing a newly reviewed snapshot so older browser overrides do not mask it.

The tracker can be served from a static host. Serve the checkout root if you want browser links to the KiCad source and revision history to work. Review access to the checkout contents before publishing them. Entries marked “Local evidence” reference sibling folders in the wider workspace.
