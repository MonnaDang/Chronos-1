# Chronos-1 FPGA

Use this folder for Chronos-1 RTL, timing/pin constraints, simulation sources
and the Vivado project. No new HDL or Vivado project has been created here yet.

The selected instrument is a **10 kHz–30 MHz impedance analyzer**. Acquire
synchronized samples from two AD9226s: channel A is `V1` before the series
reference resistor, and channel B is `V2` across the DUT. Extract complex
amplitudes at the stimulus frequency, apply the channel correction as assigned
between FPGA/host, and use `I = (V1 - V2) / Rs` and `Z = V2 / I`. Optional
incident/reflected results are calculated from voltage and current.

Define the shared sampling clock, ADC capture constraints, averaging,
calibration-data representation and FX2LP result/command protocol before RTL
implementation. See the [current design brief](../../CHRONOS-1.md).

The existing [Master FIFO loopback project](../../../../legacy/projects/Impedance-Analyzer-experiments/ebaz-project/01_MasterFIFO_LoopBack/01_MasterFIFO_LoopBack.xpr)
remains the interface reference. Review the
[module interfaces and pin budget](../../../../legacy/projects/Impedance-Analyzer-experiments/frequency-analyzer-bread-board/references/FPGA_MODULE_INTERFACES.md)
before assigning Chronos-1 signals.

Keep generated Vivado output separate from maintained RTL and constraints.
