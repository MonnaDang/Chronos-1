window.chronosStatus = {
    "date": "2026-12-10",
    "entries": [
        {
            "id": "architecture",
            "title": "Measurement architecture",
            "status": "Needs review",
            "finding": "R0P3 uses an auto-balancing bridge (ABB). The project overview and FPGA notes still describe the older series-resistor measurement.",
            "next": "Update the cross-discipline design brief with voltage/current channel polarity, ADC scaling, range states, and the impedance equation.",
            "evidence": [
                {
                    "label": "R0P3 revision history",
                    "path": "../../hardware/kicad/Changelist.txt"
                },
                {
                    "label": "ABB functional diagram",
                    "path": "../../hardware/kicad/03_ABB_TIA_Functional_Diagram.kicad_sch"
                }
            ]
        },
        {
            "id": "simulation",
            "title": "LTspice simulation",
            "status": "Needs review",
            "finding": "Existing source, ADC front-end, clock and filter decks cover individual blocks. The ABB report records nominal prototype results at 1–10 mΩ and leaves some stability cases inconclusive.",
            "next": "Match the validation deck to R0P3, including ADC reference, then record pass criteria, unresolved loop margins and corner coverage.",
            "evidence": [
                {
                    "label": "Local evidence: Chronos-1/ltspice/00_workspace/03_adc-front-end/programmable-abb-validation/reports/ABB-validation.md"
                }
            ]
        },
        {
            "id": "schematic",
            "title": "PCB schematic",
            "status": "Needs review",
            "finding": "Eight-page R0P3 schematic. KiCad 10.0.5 ERC reported 64 footprint-link warnings and zero errors at the included severities.",
            "next": "Resolve the footprint-library registration and rerun ERC. Reconcile current ADC reference and front-end settings with the simulation report.",
            "evidence": [
                {
                    "label": "Root schematic",
                    "path": "../../hardware/kicad/Chronos-1.kicad_sch"
                },
                {
                    "label": "Project footprint libraries",
                    "path": "../../hardware/kicad/fp-lib-table"
                }
            ]
        },
        {
            "id": "layout",
            "title": "PCB layout & routing",
            "status": "Blocked",
            "finding": "KiCad DRC reported 436 violations, 323 unconnected items and 452 schematic parity issues in the current board.",
            "next": "Synchronize footprints and nets from R0P3, then close clearance, width, connectivity and parity findings before fabrication.",
            "evidence": [
                {
                    "label": "Board file",
                    "path": "../../hardware/kicad/Chronos-1.kicad_pcb"
                }
            ]
        },
        {
            "id": "fpga",
            "title": "FPGA RTL & timing",
            "status": "Planned",
            "finding": "The Chronos-1 FPGA workspace contains a planning README. Legacy FIFO loopback work supplies an interface reference.",
            "next": "Define ADC capture, DDS and range control, acquisition timing, and the FX2 FIFO interface. Add RTL, constraints and a testbench.",
            "evidence": [
                {
                    "label": "Local evidence: Chronos-1/fpga/README.md"
                }
            ]
        },
        {
            "id": "firmware",
            "title": "FX2LP firmware",
            "status": "Planned",
            "finding": "The Chronos-1 FX2LP workspace contains a planning README. Legacy projects provide USB bulk-loop examples.",
            "next": "Agree on USB descriptors, endpoints, packet framing and a loopback acceptance test.",
            "evidence": [
                {
                    "label": "Local evidence: Chronos-1/fx2/README.md"
                }
            ]
        },
        {
            "id": "host",
            "title": "Host software & calibration",
            "status": "Planned",
            "finding": "The design notes describe host calibration. The active Chronos-1 directory has no dedicated host implementation folder.",
            "next": "Define capture format, complex calibration coefficients and reference-standard measurements.",
            "evidence": [
                {
                    "label": "Local evidence: Chronos-1/README.md and the ABB validation report"
                }
            ]
        },
        {
            "id": "hardware",
            "title": "Fabrication & bench bring-up",
            "status": "Blocked",
            "finding": "PCB synchronization and design-rule closure are open. The stated frequency range is a design target.",
            "next": "Prepare fabrication outputs after board checks, then record power, clock, USB, ADC and calibrated impedance measurements.",
            "evidence": [
                {
                    "label": "Board status",
                    "path": "../../hardware/kicad/README.md"
                }
            ]
        },
        {
            "id": "git",
            "title": "Git & project documentation",
            "status": "In progress",
            "finding": "The nested PCB repository has a local schematic revision-label update. Simulation, FPGA and FX2LP workspaces live beside that repository.",
            "next": "Review the proposed repository layout and commit the tracker separately from hardware edits.",
            "evidence": [
                {
                    "label": "Repository review",
                    "path": "REVIEW.md"
                }
            ]
        }
    ]
};
