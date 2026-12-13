# Interface contracts

| Interface | Current definition | Open contract |
| --- | --- | --- |
| EXC → AFE | Filtered DDS output feeds the selected source path. | Per-range drive and mute timing. |
| AFE → DAQ | DUT voltage and current-derived differential pairs. | Electrical span, polarity and reference agreement. |
| CLK → DAQ/EXC | ADC sampling and DDS reference paths appear in hardware. | Clock rates by mode, jitter budget and timing constraints. |
| DAQ → FPGA | Parallel ADC acquisition shown on the digital and acquisition sheets. | Pin/timing closure and sample alignment. |
| FPGA ↔ FX2LP | FIFO/GPIF connection shown on the interface sheet. | Direction, flags, clocking, packet framing and throughput. |
| USB → HOST | USB transport and existing loopback prototype. | Descriptor compatibility, calibration format and error handling. |
| PWR → subsystems | Converter and LDO rails shown on the power sheet. | Verified sequencing, load limits and noise budgets. |

Use the [system sources](../subsystems/README.md) for exact nets and pins. Confirm interfaces against the hardware and configuration before assigning firmware or RTL compatibility.
