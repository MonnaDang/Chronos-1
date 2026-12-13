# FPGA — FPGA acquisition and processing

## Purpose and implementation

EBAZ4205 is the FPGA integration platform. Legacy FIFO loopback supplies a reference. Chronos-1 acquisition and complex-processing RTL was not identified.

| Stable ID | Block |
| --- | --- |
| FPGA-CAP-001 | Parallel capture |
| FPGA-CTRL-001 | DDS and range control |
| FPGA-FIFO-001 | FX2 interface |

## Design requirements and dependencies

Consumes DAQ samples, controls EXC and AFE, and exchanges data with USB. See the [system architecture](../architecture/system.md) for the block diagram and the [interface contracts](../interfaces/README.md) for boundaries. Detailed limits and acceptance criteria are TBD where absent from the [requirements records](../../tracker/data/requirements).

## Design rationale and source

[KiCad sheet](../../hardware/kicad/05_FX2_and_FPGA.kicad_sch). The [FPGA workspace](../../fpga/README.md) documents the legacy reference. Use the [revision history](../../hardware/kicad/Changelist.txt) to scope changes. Additional component trade-offs and approved operating equations beyond the cited sources are TBD.

## Simulation, review, layout and bring-up

Review pin assignments, capture clocks, input delay and FIFO crossings. Build and time the design before hardware integration. See [verification](../verification/README.md) and [bring-up](../bringup/README.md). Record revision, configuration, criteria and evidence for each check. Subsystem-specific acceptance evidence and unresolved criteria belong in [YAML](../../tracker/data/subsystems/FPGA.yaml).
