# Verification

Use [tracker records](../../tracker/README.md) as the verification source of truth. Record tool version, parameters, source revision, inputs, criteria and retained evidence. Treat schematic ERC, physical DRC, schematic parity, simulation and bench results as separate checks.

Rerun from `hardware/kicad/` with KiCad 10.0.5:

```powershell
kicad-cli sch erc --format json -o "$env:TEMP/chronos-erc.json" Chronos-1.kicad_sch
kicad-cli pcb drc --schematic-parity --format json -o "$env:TEMP/chronos-drc.json" Chronos-1.kicad_pcb
```

Rerun LTspice studies using their recorded models and configuration. Build FPGA and FX2 artifacts in isolated output directories and retain provenance. Bench observations must include instrument settings, fixture and board identification.
