# DAQ — Data acquisition

## Purpose and implementation

AD8138 stages condition the voltage and current channels for the AD9226 pair. R0P1 changelist identifies a programmable 1.5 V reference change. Confirm actual configured span and coding in the schematic and on the bench.

| Stable ID | Block |
| --- | --- |
| DAQ-DRV-001 | Dual differential drivers |
| DAQ-ADC-001 | Dual AD9226 |
| DAQ-REF-001 | ADC reference |

## Design requirements and dependencies

AFE supplies both channels. CLK supplies sampling and FPGA consumes parallel samples. See the [system architecture](../architecture/system.md) for the block diagram and the [interface contracts](../interfaces/README.md) for boundaries. Detailed limits and acceptance criteria are TBD where absent from the [requirements records](../../tracker/data/requirements).

## Design rationale and source

[KiCad sheet](../../hardware/kicad/06_ADC_and_DDS_Digital_and_Power.kicad_sch).  Use the [revision history](../../hardware/kicad/Changelist.txt) to scope changes. Additional component trade-offs and approved operating equations beyond the cited sources are TBD.

## Simulation, review, layout and bring-up

Review common-mode range, clipping, ADC reference decoupling and acquisition alignment. Measure both channel gains and phases with the actual fixture. See [verification](../verification/README.md) and [bring-up](../bringup/README.md). Record revision, configuration, criteria and evidence for each check. Subsystem-specific acceptance evidence and unresolved criteria belong in [YAML](../../tracker/data/subsystems/DAQ.yaml).
