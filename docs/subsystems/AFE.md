# AFE — Analog front end

## Purpose, function and concept

**AFE-ABB-001** is the auto-balancing bridge. **AFE-RNG-001** selects feedback and measurement ranges. **AFE-DUT-001** covers the Kelvin DUT interface. Excitation passes through a selectable source resistance into the DUT. The bridge holds DUT_LO near the virtual ground and converts DUT current into a feedback voltage. A separate path senses the differential DUT voltage. Both paths feed AD8138 differential drivers and the dual AD9226 acquisition chain.

## Requirements and operating model

For positive current from DUT_HI to DUT_LO, let $V_D=V(DUT_HI)-V(DUT_LO)$. The ideal resistive feedback current is $(V_{LO}-V_{IOUT})/R_{ref}$. Actual DUT current also includes compensation and parasitic paths. For the cited model the voltage channel is $A_V=V(ADCVP)-V(ADCVN)$, and the PCB current mapping is $A_I=V(ADCIP)-V(ADCIN)$. The report records the current-driver polarity swap. Check polarity against the exact board revision before applying coefficients.

$$
H_V=A_V/V_D,\qquad H_I=A_I/I_D,\qquad Z=(A_V/A_I)(H_{I,cal}/H_{V,cal})
$$

The report uses nominal $H_{V,0}=(1+998/R_G)G_{U1}$ and $H_{I,0}=R_{ref}G_{U6}$. Apply complex corrections by frequency and range. Range sequencing, settling time and system accuracy limits are TBD.

## Components, interfaces and implementation

R0P3 uses AD8009 stages, relay feedback selection, and differential ADC drivers. Source, DUT, feedback, and DAQ connections are shown in the [front-end sheet](../../hardware/kicad/08_ADC_Front_End.kicad_sch) and [functional diagram](../../hardware/kicad/03_ABB_TIA_Functional_Diagram.kicad_sch). Power, clock, excitation, digital control and calibration dependencies are defined in the [interface notes](../interfaces/README.md).

## Simulation and analysis

The [prototype ABB report](../../ltspice/00_workspace/03_adc-front-end/programmable-abb-validation/reports/ABB-validation.md) records a 25 Ω source range, 25 Ω effective feedback, 499 Ω U7 input resistor and 1 V p-p drive for the nominal 1–10 mΩ study. It evaluates a 10 Ω + 10 pF compensation branch, adds 249 Ω across the AD8138 input pairs, and calls for muted range switching. These are model conditions. At 1 mΩ the report gives 38.53 mV p-p voltage ADC signal and 0.4979 V p-p current ADC signal. Noise is modeled for synchronous measurement. Some loop margins are inconclusive, and fixture-specific calibration is required for high impedances. Match reference and ADC span before comparing code utilization.

## Review, layout and bring-up

Review symbols, footprints, feedback connectivity and driver polarity with the active schematic. Protect Kelvin sense routing and control coupling to the summing node. Verify the bias and rails before connecting a DUT. Check polarity and clipping on both channels and record loop/range behavior with representative standards. Acceptance thresholds and physical data are TBD. Follow [bring-up](../bringup/README.md) and the [verification index](../verification/README.md).

## History

R0P1 changed the measurement concept to ABB and revised amplifier/reference configuration. R0P3 refined schematic documentation and power details. The [revision history](../../hardware/kicad/Changelist.txt) and ADR-ABB-001 record the available rationale.
