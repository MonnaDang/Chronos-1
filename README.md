# Chronos-1

Chronos-1 is a frequency and complex impedance measurement platform targeting 10 kHz–30 MHz. R0P3 uses an auto-balancing bridge. A DDS stimulates the DUT, separate voltage and current paths feed synchronized ADCs, and complex channel ratios are corrected with calibration coefficients.

Start with the [system architecture](docs/architecture/system.md), [subsystem notes](docs/subsystems/README.md), [interfaces](docs/interfaces/README.md) and [verification guide](docs/verification/README.md). The [reference collection](docs/references/README.md) holds datasheets and application notes. The [repository tree](docs/project-management/repository-tree.md) maps physical paths. [YAML records](tracker/README.md) own status. The [migration report](docs/project-management/migration-report.md) describes what was validated locally.

| Workspace | Tool |
| --- | --- |
| [KiCad project](hardware/kicad/Chronos-1.kicad_pro) | KiCad 10.0.5 |
| [Simulation](simulation/README.md) | LTspice on Windows |
| [FPGA](fpga/README.md) | Vivado, using legacy loopback as reference |
| [FX2LP](firmware/fx2/README.md) | SDCC and PowerShell |
| [Host](host/README.md) | Toolchain TBD |

R0P3 is a schematic baseline. The board still needs synchronization, and full simulation and hardware evidence remain open. See the [hardware revision history](hardware/kicad/Changelist.txt).
