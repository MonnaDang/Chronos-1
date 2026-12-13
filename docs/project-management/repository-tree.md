# Repository tree

```text
Chronos-1/
  .git/                  Original PCB repository metadata, promoted to root
  hardware/kicad/        Active KiCad project and project-relative libraries
  pcb_archive/           Historical layouts and exports
  simulation/            Simulation navigation
  ltspice/               Existing numbered LTspice workspace
  fpga/                  FPGA planning and legacy reference links
  firmware/fx2/          Loopback sources, local library and preserved binaries
  host/                  Planned host workspace
  docs/                  Architecture, subsystems, verification and project reports
    references/          Local reference collection and conversion inputs
  tracker/               YAML records, schemas, validator and archived prototype
  releases/              Artifact inventory and manifest guidance
```

The original tree kept Git and the tracker inside `pcb/` and firmware at `fx2/`. The [manifest](migration-manifest.yaml) maps original paths and retained dependencies.
