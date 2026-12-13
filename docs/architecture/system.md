# System architecture

The R0P3 [overview](../../hardware/kicad/02_Chronos-1_Block_Diagram.kicad_sch) and [functional diagram](../../hardware/kicad/03_ABB_TIA_Functional_Diagram.kicad_sch) define the current partition.

```mermaid
flowchart LR
    PWR[PWR rails] --> EXC[EXC DDS and driver]
    PWR --> AFE[AFE ABB and ranges]
    PWR --> DAQ[DAQ dual ADC]
    EXC --> AFE
    AFE -->|DUT voltage and current| DAQ
    CLK[CLK clock] --> DAQ
    CLK --> EXC
    DAQ --> FPGA[FPGA capture and processing]
    FPGA -->|FIFO| USB[USB FX2LP]
    USB --> HOST[HOST capture and calibration]
    FPGA -->|range and stimulus controls| AFE
    FPGA -->|DDS controls| EXC
```

Stable IDs and physical sources are indexed in the [subsystem directory](../subsystems/README.md). See the [ABB model](../subsystems/AFE.md) for voltage and current phasors. Firmware and host responsibilities are design intent until the packet and calibration interfaces are established.
