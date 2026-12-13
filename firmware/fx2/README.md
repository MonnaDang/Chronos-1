# FX2LP firmware

The local [master FIFO loopback](01_MasterFIFO_LoopBack/build.ps1) contains SDCC sources, descriptors, a GPIF waveform and preserved build output. It is a transport prototype. The Chronos-1 acquisition protocol, board compatibility and deployment process remain TBD.

The script resolves the neighboring FX2 library by relative path. Its SDCC installation path is configurable with the existing SdccBin parameter. Review the library license and source provenance before preparing redistribution. See the [isolated build evidence](../../docs/verification/fx2-build.md) and the [interface contracts](../../docs/interfaces/README.md).
