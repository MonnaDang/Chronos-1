# PWR — Power management

## Purpose and implementation

Dual TPS5430DDAR converter paths and LDO regulation feed the digital and analog electronics. R0P2 revised the buck rails to ±8 V and R0P3 adjusted 3.3 V and 5 V regulator resistors.

| Stable ID | Block |
| --- | --- |
| PWR-IN-001 | Input protection |
| PWR-BUCK-001 | Positive and negative conversion |
| PWR-LDO-001 | Regulation and distribution |

## Design requirements and dependencies

EXC, AFE, DAQ, CLK, FPGA and USB depend on these rails. See the [system architecture](../architecture/system.md) for the block diagram and the [interface contracts](../interfaces/README.md) for boundaries. Detailed limits and acceptance criteria are TBD where absent from the [requirements records](../../tracker/data/requirements).

## Design rationale and source

[KiCad sheet](../../hardware/kicad/04_Power_Supply.kicad_sch).  Use the [revision history](../../hardware/kicad/Changelist.txt) to scope changes. Additional component trade-offs and approved operating equations beyond the cited sources are TBD.

## Simulation, review, layout and bring-up

Verify input range, sequencing, ripple and loading. Inspect switching loops and regulator dissipation. See [verification](../verification/README.md) and [bring-up](../bringup/README.md). Record revision, configuration, criteria and evidence for each check. Subsystem-specific acceptance evidence and unresolved criteria belong in [YAML](../../tracker/data/subsystems/PWR.yaml).
