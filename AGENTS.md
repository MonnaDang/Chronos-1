# Chronos-1 maintenance

- Start with the [repository tree](docs/project-management/repository-tree.md) and [architecture](docs/architecture/system.md). Follow the enclosing workspace guidelines for local references and tool use.
- Keep circuit, RTL, firmware and host sources in their tool workspaces. Keep design rationale in Markdown and verification state in [YAML records](tracker/README.md).
- Assign stable identifiers independent of filenames, sheet numbers and reference designators. Keep identifiers when moving files and update incoming links.
- Update design notes, interface contracts and relevant records with a source change. Compare each linked verification baseline with changed paths and configuration. Mark affected evidence stale until it has been rerun or its applicability reviewed.
- Record commands, revisions, acceptance criteria, results and evidence before asserting a pass. Preserve unknowns and distinguish simulation, review and physical measurements.
- Preserve known working revisions, original evidence, build inputs and vendor attribution. Check redistribution terms before preparing imported references for tracking. Store generated outputs separately.
- Verify matches between hardware, bitstream, firmware, host software and calibration before recording release compatibility.
- Git commits, pushes and publication require explicit user authorization.
