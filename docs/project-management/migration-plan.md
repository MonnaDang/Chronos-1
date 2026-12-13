# Migration plan

1. Inventory the active tree and record the current Git HEAD and tool references.
2. Copy the complete pre-migration tree to an external sibling-folder backup, including hidden Git metadata, working edits and generated files.
3. Promote the existing Git metadata to the Chronos-1 root. Keep the KiCad bundle intact under hardware/kicad and move the tracker into its own root directory. Preserve the previous tracker UI in tracker/web.
4. Integrate FX2 planning under firmware/fx2. Keep doc, ltspice, and pcb_archive in place for compatibility. Document those exceptions and index simulation and release evidence.
5. Repair known active paths. Preserve schematic, PCB and library file bytes.
6. Add Markdown documentation and YAML records. Rerun KiCad ERC and DRC and compare against the original checks.
