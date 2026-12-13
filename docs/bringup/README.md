# Bring-up sequence

1. Record board revision, assembly changes and the exact binary and calibration configuration.
2. Inspect assembly and verify rails, current draw and reference levels before stimulus.
3. Check DDS output, ADC clocks, channel polarity and capture timing.
4. Exercise USB enumeration and loopback before streaming ADC data.
5. Check range/mute transitions and validate open, short and known impedances with the actual fixture.
6. Record repeating measurements and compare to agreed requirements.

Record outcomes under [verification tests](../../tracker/data/verification). Limits and ordering constraints beyond this outline are TBD.

The DUT calibration options R1, R2, C8, and C10 use 1206 pads and remain DNP for normal assembly. Measure the fitted standard at the DUT terminals and record which options are populated with the calibration results.

The passive footprint update uses 0603 for standard resistors and the DDS reconstruction inductors, 0805 for the locally listed 1% DDS RSET resistor, and the existing power footprints for the TPS5430 inductors. Recheck DDS filter response after fitting the selected inductors and verify converter inductor saturation and heating under load. The [passive BOM](../../releases/Chronos-1-passive-bom.csv) lists schematic sourcing candidates and open checks. KiCad 10 XML netlist export verified unchanged connectivity on 235 nets.

The saved PCB received 12 footprint replacements on existing circuits. Schematic C31, C38, C43 and C50 retain their PCB references. Schematic C114, C117, C90 and C91 map to PCB C6, C8, C92 and C93. Schematic R3 and L1–L3 map to PCB R14 and L2–L4. Each pad kept its board net, and the C38 and C43 power connections received short trace extensions. The saved board still represents the older power, ADC reference and DUT circuits. Reconcile those circuits before assembly from the schematic BOM. DRC still reports existing board errors and silkscreen clearances around some changed footprints. Bench verification is pending.
