# CLK — Clock and synchronization

## Purpose and implementation

Clock paths support coherent capture and stimulus. Schedule, clock-domain crossing and jitter budgets are TBD.

| Stable ID | Block |
| --- | --- |
| CLK-SMP-001 | ADC sample clock |
| CLK-DDS-001 | DDS reference |

## Design requirements and dependencies

Feeds EXC and DAQ. FPGA capture constraints must reflect the actual clock source and phase. See the [system architecture](../architecture/system.md) for the block diagram and the [interface contracts](../interfaces/README.md) for boundaries. Detailed limits and acceptance criteria are TBD where absent from the [requirements records](../../tracker/data/requirements).

## Design rationale and source

[KiCad sheet](../../hardware/kicad/07_DSS_and_ADC_Acquisition.kicad_sch).  Use the [revision history](../../hardware/kicad/Changelist.txt) to scope changes. Additional component trade-offs and approved operating equations beyond the cited sources are TBD.

## Simulation, review, layout and bring-up

Review termination and return paths. Check amplitude, edge quality and skew at receiver pins. See [verification](../verification/README.md) and [bring-up](../bringup/README.md). Record revision, configuration, criteria and evidence for each check. Subsystem-specific acceptance evidence and unresolved criteria belong in [YAML](../../tracker/data/subsystems/CLK.yaml).
