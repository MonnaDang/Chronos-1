# Migration report

## Changes

- Promoted the existing Git metadata from `pcb/.git` to the Chronos-1 root. HEAD remains `41ecad8`. Nothing was staged, committed or pushed.
- Moved all 359 local FX2 bundle files under `firmware/fx2/`, preserving USB descriptors, source, library dependencies and existing build outputs. Updated its README and kept its relative library path.
- Moved the earlier tracker into `tracker/web/`, preserving it as a historical prototype and repairing local evidence links. Added a canonical YAML record set, two schemas, a validator and a separate artifact inventory.
- Preserved the prior root overview under `docs/references/` and repaired its relative links. Added the system architecture, eight subsystem pages, requirements, interfaces, verification, bring-up, decisions, references and releases documentation.
- Added an independent backup of the original tree. See the [migration manifest](migration-manifest.yaml) for its location and verified counts. To recover, first inspect the backup as a separate copy. It retains the original nested Git metadata and pre-migration working files.

## Hardware and compatibility

After KiCad closed, the active bundle moved from `pcb/` to `hardware/kicad/`. The schematic hierarchy, board, rules and local library tables moved together. Project documentation links, parent workspace links, tracker inputs and the schematic PDF inventory now use the new location.

The numbered LTspice workspace remains at its established path. The local document collection moved from `doc/` into `docs/references/`; both conversion entry points and the search index were updated. The R0P3 archive's PCB entry matches the active PCB byte for byte. Its schematic and project entries differ from the working copies. The FX2 HEX and IHX files have the same SHA-256. All originals were retained.

## Engineering evidence and validation

The [verification guide](../verification/README.md) and [tracker records](../../tracker/README.md) separate concept, implementation, simulation, review, integration and release readiness. The isolated SDCC loopback build succeeded. It establishes build compatibility for the prototype inputs only. See the [build evidence](../verification/fx2-build.md).

KiCad results and the comparison with an isolated copy are recorded in [KiCad observations](../verification/kicad-observations.md). No new circuit simulation, FPGA synthesis, device programming, system test or physical measurement was performed in this migration.

The main evidence gaps are PCB synchronization, ADC reference and ABB model alignment, FPGA constraints, USB framing, hardware bring-up and calibration. See the [gap analysis](documentation-gap-analysis.md) and the [portal plan](portal-implementation-plan.md).

## Local checks completed

- YAML validation covered 17 records and 22 subsystem blocks, including evidence paths, references and input hashes.
- The relative Markdown link check passed across 39 project documentation files. The retained KiCad reports matched the original finding counts by type and severity.
- Git diff whitespace checks passed. The index is unchanged, so Git currently shows relocated project files as unstaged deletions at the former repository-relative paths and additions under hardware/kicad. Review the paired paths together.

## Final KiCad move

Verified all 889 relocated file hashes before documentation edits. The active post-move ERC and DRC totals match the pre-move results. The [KiCad observations](../verification/kicad-observations.md) record the difference in DRC categories. After the PDF viewer closed, the duplicate schematic PDF was removed after its SHA-256 matched the active copy under `hardware/kicad/`. The empty `pcb/` directory was then removed.

## Reference consolidation

Moved 3,698 files from `doc/` to `docs/references/` and verified their hashes before updating links. Updated the document and study conversion paths and study-copy provenance. The AD9226 scratch conversion produced 28 native pages and local images. The collection audit passed 78 of 79 entries. The supplier electrolytic PDF was already unavailable. Removed four obsolete root `blockdiagram*` files and redirected affected documentation to the current architecture or the historical concept diagrams.
