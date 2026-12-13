# FX2LP loopback build evidence

On 2026-12-10, copied `firmware/fx2/01_MasterFIFO_LoopBack` and `firmware/fx2/fx2lib-master` into a temporary directory and ran the PowerShell build with its default SDCC path. The command exited successfully and produced `build/firmware.hex`. SDCC emitted optimizer warning 110 for lines 243 and 244 of `firmware.c`. The script reported 3469 application CODE bytes and 137 XDATA bytes. These are build observations. The original binary and source contents were preserved. USB operation and board compatibility require separate tests.
