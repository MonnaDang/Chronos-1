# Repository audit

The active baseline is R0P3, identified by the active KiCad changelist, schematic revision metadata, and the nested PCB Git checkout at `41ecad8`. The layout remains older than the schematic by KiCad parity evidence. The prior series-resistor overview is historical. The active measurement is ABB.

| Area | Inventory and dependency |
| --- | --- |
| Active hardware | Eight KiCad sheets, board, project, design rules, library tables, local symbols and footprints, a schematic PDF and local editor history. Preserve relative hierarchy, library nicknames and all model references. |
| Archived hardware | `pcb_archive/` and `Chronos-1_R0P3.zip` preserve earlier work and a baseline package. An archive name alone does not establish release status. |
| Simulation | `ltspice/00_workspace` contains editable benches and structured studies. Other numbered directories hold documentation, vendor material, archived benches, runs and results. Relative model includes and scripts make this a single tool workspace. |
| FPGA | `fpga/` is a planning workspace. Legacy master FIFO loopback in the parent workspace has RTL, constraints, Vivado project files, Tcl and generated runs. |
| Firmware and host | `fx2/` held a local SDCC master-FIFO loopback with firmware, descriptors, GPIF source, vendored FX2 library and generated binaries. Additional legacy USB and host experiments stay in the parent workspace. No maintained Chronos-1 host application was identified. |
| References | `doc/` holds original PDFs, indexed Markdown, notes, diagrams and source metadata. Parent conversion/index tooling uses that path. |
| Generated and historical material | Preflight recursive count was 18,980 files, about 3.99 GB, including 5,079 RAW files. Existing run decks, logs, editor files and archive copies are retained locally. |
| Duplicate and obsolete candidates | The archived PCB and exported baseline duplicate active project roles. Repeated output names and local history are expected. Use the manifest and inventory for future hash review. |

Vendor SPICE models, imported datasheets, converted manufacturer text and archived packages require a redistribution review. KiCad library attribution stays with the library. No external licenses or release compatibility are inferred.

## Path and provenance notes

- Relative KiCad Sheetfile values and the KIPRJMOD local library tables depend on moving the bundle together. Footprint models use the KiCad 10 model environment variable. No separate local STEP or WRL file was identified in the active project.
- The FX2 script has an overridable SDCC bin path with a Windows Program Files default. It resolves fx2lib-master adjacent to the prototype directory. The FPGA README links the enclosing workspace's legacy Vivado project and pin budget, so a standalone copy needs those references supplied separately.
- The source, capacitor, ADC and clock LTspice folders include runnable decks, model inputs and Python scripts. Existing vendor material includes TMUX1208 PSpice files and imported component models. Local manufacturer datasheets and bundled vendor assets require a redistribution review before tracking.
- A SHA-256 comparison confirmed that the packaged R0P3 board equals the active board, while the archive schematic and project differ. The local HEX and IHX payloads have identical hashes. The backup retained all copies.
