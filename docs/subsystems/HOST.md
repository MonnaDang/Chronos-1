# HOST — Host software

## Purpose and implementation

The planned host receives captures and applies range- and frequency-dependent complex correction. No maintained instrument application was identified.

| Stable ID | Block |
| --- | --- |
| HOST-IO-001 | Device transport |
| HOST-CAL-001 | Calibration and complex estimator |
| HOST-GUI-001 | Measurement presentation |

## Design requirements and dependencies

Depends on USB record framing and AFE/DAQ polarity and scaling. See the [system architecture](../architecture/system.md) for the block diagram and the [interface contracts](../interfaces/README.md) for boundaries. Detailed limits and acceptance criteria are TBD where absent from the [requirements records](../../tracker/data/requirements).

## Design rationale and source

[Host workspace](../../host/README.md).  Use the [revision history](../../hardware/kicad/Changelist.txt) to scope changes. Additional component trade-offs and approved operating equations beyond the cited sources are TBD.

## Simulation, review, layout and bring-up

Define raw-capture fixtures, decoding tests, calibration storage and performance acceptance criteria. Circuit footprint and PCB layout review are outside the host scope. See [verification](../verification/README.md) and [bring-up](../bringup/README.md). Record revision, configuration, criteria and evidence for each check. Subsystem-specific acceptance evidence and unresolved criteria belong in [YAML](../../tracker/data/subsystems/HOST.yaml).
