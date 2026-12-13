# USB — FX2LP communication

## Purpose and implementation

CY7C68013A and a 24 MHz crystal appear in the hardware design. The local SDCC loopback bundle has descriptors, GPIF waveform and USB firmware for interface experiments.

| Stable ID | Block |
| --- | --- |
| USB-FX2-001 | FX2LP transport |
| USB-GPIF-001 | Parallel FIFO interface |

## Design requirements and dependencies

Requires PWR and matching FPGA and HOST interface contracts. See the [system architecture](../architecture/system.md) for the block diagram and the [interface contracts](../interfaces/README.md) for boundaries. Detailed limits and acceptance criteria are TBD where absent from the [requirements records](../../tracker/data/requirements).

## Design rationale and source

[KiCad sheet](../../hardware/kicad/05_FX2_and_FPGA.kicad_sch). The [loopback build](../../firmware/fx2/01_MasterFIFO_LoopBack/build.ps1) uses the neighboring FX2 library. Use the [revision history](../../hardware/kicad/Changelist.txt) to scope changes. Additional component trade-offs and approved operating equations beyond the cited sources are TBD.

## Simulation, review, layout and bring-up

Review the USB connector, clock, endpoint configuration and FPGA-side flag timing. Confirm enumeration and bidirectional transfer on the intended board. See [verification](../verification/README.md) and [bring-up](../bringup/README.md). Record revision, configuration, criteria and evidence for each check. Subsystem-specific acceptance evidence and unresolved criteria belong in [YAML](../../tracker/data/subsystems/USB.yaml).
