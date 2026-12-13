> Historical overview. Current architecture and paths are documented in the [root README](../../README.md).

# Chronos-1

This is the master project for the repository. Use the
[documentation directory](../../../../../doc/README.md) to find related collections.

**Impedance analyzer targeting 10 kHz–30 MHz**.

The [reference-inspired block diagrams](diagrams/README.md) show the current
schematic's control interfaces and measurement path (2026-11-16). Open
[historical concept diagram](diagrams/chronos-reference-concept.drawio) for the two concept pages. See the [current architecture](../architecture/system.md) for the maintained design overview. The current circuit places the DUT before the
grounded reference resistor; the older architecture description below remains
to be reconciled as documented in the diagram notes.

Architecture selected on **2026-11-05 (Asia/Saigon)**: the AD9851 drives the DUT
through a known series reference resistor. Two AD9226s simultaneously measure
the voltages before the resistor and across the DUT. The EBAZ4205 FPGA extracts
complex amplitudes and calculates current/impedance, with host calibration over
FX2LP USB. The initial architecture does not require a directional coupler,
RF transformer or AD8302.

High-impedance sensing, ADC drivers/filters, shared sample clock and fixture
calibration still need implementation and validation. The frequency range is
a design target, not a measured specification. See the
[selected architecture and requirements](../../../CHRONOS-1.md#selected-measurement-architecture).

```text
Chronos-1/
    fpga/       FPGA RTL, constraints and Vivado project work
    fx2/        FX2LP firmware and USB interface work
    pcb/        KiCad schematic, PCB and project settings
    doc/        IC datasheets, application notes and searchable Markdown
```

Open [pcb/Chronos-1.kicad_pro](../../hardware/kicad/Chronos-1.kicad_pro) in KiCad to continue
placing components. The [PCB setup notes](../../hardware/kicad/README.md) explain the shared
symbol libraries and schematic-to-PCB workflow.

The FPGA and FX2 folders are starting workspaces; their READMEs link the
existing interface examples. Those examples remain in their original folders.

See the [design brief](../../../CHRONOS-1.md) for generation/respin naming and the
[parts study](../../../sourcing/VNA_PARTS_STUDY_SHORTLIST.md) for component candidates.

The [component document collection](README.md) contains original PDFs,
searchable Markdown, local figures, source records and a per-IC index.
