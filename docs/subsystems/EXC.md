# EXC — Excitation

## Purpose and implementation

AD9851 feeds a low-pass filter and an AD8009 driver. The selected source resistance sets DUT drive conditions.

| Stable ID | Block |
| --- | --- |
| EXC-DDS-001 | AD9851 DDS |
| EXC-LPF-001 | Reconstruction filter |
| EXC-DRV-001 | Driver and programmable source resistance |

## Design requirements and dependencies

CLK supplies the reference and FPGA supplies programming. AFE loads the selected range. See the [system architecture](../architecture/system.md) for the block diagram and the [interface contracts](../interfaces/README.md) for boundaries. Detailed limits and acceptance criteria are TBD where absent from the [requirements records](../../tracker/data/requirements).

## Design rationale and source

[KiCad sheet](../../hardware/kicad/07_DSS_and_ADC_Acquisition.kicad_sch).  Use the [revision history](../../hardware/kicad/Changelist.txt) to scope changes. Additional component trade-offs and approved operating equations beyond the cited sources are TBD.

## Simulation, review, layout and bring-up

Review filter response, drive amplitude, loading and mute behavior by range. Keep fast source loops away from voltage sensing. See [verification](../verification/README.md) and [bring-up](../bringup/README.md). Record revision, configuration, criteria and evidence for each check. Subsystem-specific acceptance evidence and unresolved criteria belong in [YAML](../../tracker/data/subsystems/EXC.yaml).
