# R0P3 KiCad migration evidence

KiCad 10.0.5 reran ERC, DRC and schematic parity on the active project under `hardware/kicad/`. Counts by severity match the pre-move baseline. The DRC breakdown has one fewer shorting-items error and one more clearance error. The schematic and board file hashes were unchanged by the move. The retained JSON reports are from the active post-move run.

| Check | Findings |
| --- | --- |
| ERC | 64 footprint-link warnings, 0 errors. The warnings identify FrequencyAnalyzer_Parts as missing from the current configuration. |
| PCB DRC | 436 violations, including 270 errors and 166 warnings. |
| Board connectivity | 323 unconnected items. |
| Schematic parity | 452 issues, including 199 net conflicts, 54 missing footprints and 22 extra footprints. |

The local footprint table repeats the FrequencyAnalyzer_Parts nickname. The matching counts show that the test path did not change the reported findings. They do not establish electrical or manufacturing readiness. The applicable requirement and result are in [REV-PCB-001](../../tracker/data/reviews/REV-PCB-001.yaml). See the [verification guide](README.md) for commands.
