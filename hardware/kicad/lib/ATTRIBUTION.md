# Symbol attribution

Chronos-1 consolidation (2026-11-08) additionally imports the design's cached
KiCad symbols, including MC34063AD, L7905, CAT24C128, PCF8574AT, SG-8002CA,
74HC04, TL431LP, ULN2003A and Conn_01x04, into FrequencyAnalyzer_Parts.
It reuses the maintained EBAZ4205_DATA symbol and copies assigned footprints
from the installed KiCad library or the existing repository libraries into
FrequencyAnalyzer_Parts.pretty. Original footprint names, source paths and
source-file hashes are recorded in chronos_library_manifest.json. These copies
retain the same upstream KiCad attribution, CC BY-SA 4.0 license and electronic
design exception. Local connector and EBAZ geometry retains its existing
repository provenance; consolidation does not mechanically qualify those parts.

The source collection for imported parts is the KiCad community symbol library:
https://gitlab.com/kicad/libraries/kicad-symbols . Files were copied from the
locally installed KiCad 10.0.5 library on 2026-10-27. Original library/symbol
names and whole-source-file SHA-256 hashes are listed in `symbol_manifest.json`.

KiCad-derived material is redistributed under CC BY-SA 4.0 with the KiCad
electronic-design exception; see `LICENSE_KICAD.md`. Local changes include
flattening inherited symbol definitions, provenance properties, and correction
of the FX2LP SCL electrical type and FIFOADR labels. Copyright in the upstream
material remains with its respective KiCad library contributors.

The existing module symbols originate from this repository's module-reference
work. New carrier variants reuse those definitions. The custom AD9226 symbols
were drawn from the manufacturer's published package pin information, with
source references in `README.md`. The newly authored symbol-library additions
are also distributed under CC BY-SA 4.0 with the same KiCad design exception.

ADP2384 is locally drawn from the manufacturer's Rev. A pin configuration
and function table (page 6). LTC1877 adapts the KiCad LTC1878EMS8 drawing,
with device identity and metadata replaced and the full pin map checked
against the LTC1877 Rev. B datasheet (pages 2 and 6). Both additions retain
the same symbol-library license and design exception.

SN74LVC244APW adapts the KiCad Logic_LevelTranslator:SN74LVC245APW drawing,
with pin numbers, names and electrical types changed to match TI SN74LVC244A
SCAS414AG Figure 4-2 and Table 4-1 (pages 3-4). It uses the same symbol-library
license and design exception.

The LM1086IS symbols adapt KiCad Regulator_Linear:LM1084-3.3, and TPS5430DDAR
adapts Regulator_Switching:TPS5430DDA. The local regulator footprints adapt
KiCad's TO-263-3_TabPin2 and DDA0008B SOIC-8 PowerPAD land patterns. This material
uses the same KiCad library license and design exception.

AD8066ARZ uses the KiCad Amplifier_Operational:AD8620 drawing. G6S-2-DC5 uses
the KiCad Relay:G6S-2 drawing. The pin maps and package assignments follow
the linked Analog Devices and Omron datasheets. Both symbols use the same
KiCad library license and design exception.

AD8138ARZ adapts the KiCad Amplifier_Difference:THS4521ID drawing. Pin 7 is
changed to NC, and the device metadata follows the AD8138 Rev. G datasheet.
It uses the same KiCad library license and design exception.
