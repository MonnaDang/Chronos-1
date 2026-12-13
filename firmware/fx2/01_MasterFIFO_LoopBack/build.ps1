param([string]$SdccBin = 'C:\Program Files\SDCC\bin')
$ErrorActionPreference = 'Stop'
$env:Path = $SdccBin + ';' + $env:Path
$library = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\fx2lib-master'))
$build = Join-Path $PSScriptRoot 'build'
$libBuild = Join-Path $build 'lib'
New-Item -ItemType Directory -Path $libBuild -Force | Out-Null
function Invoke-Tool([string]$Name, [string[]]$ToolArgs) {
    & (Join-Path $SdccBin $Name) @ToolArgs
    if ($LASTEXITCODE -ne 0) { throw "$Name failed ($LASTEXITCODE)" }
}

function Invoke-SizeReport {
    param([string]$BuildDirectory)

    $memPath = Join-Path $BuildDirectory 'firmware.mem'
    $mapPath = Join-Path $BuildDirectory 'firmware.map'
    if (-not (Test-Path -LiteralPath $memPath) -or
        -not (Test-Path -LiteralPath $mapPath)) {
        Write-Warning 'Size report skipped: firmware.mem or firmware.map is missing.'
        return
    }

    $memory = Get-Content -LiteralPath $memPath -Raw
    $mapLines = Get-Content -LiteralPath $mapPath
    # Map files repeat area headings across pages. Count each area only once.
    $areas = @{}
    foreach ($line in $mapLines) {
        if ($line -match '^\s*(\S+)\s+([0-9A-Fa-f]{8})\s+([0-9A-Fa-f]{8})\s+=\s+\d+\.\s+bytes\s+\([^)]*CODE\)') {
            $areas[$Matches[1]] = @{
                Address = [Convert]::ToInt32($Matches[2], 16)
                Size = [Convert]::ToInt32($Matches[3], 16)
            }
        }
    }
    if (-not $areas.ContainsKey('CSEG')) {
        Write-Warning 'Size report skipped: unrecognized SDCC map format.'
        return
    }

    $codeBytes = 0
    foreach ($name in $areas.Keys) {
        if ($name -notin @('DSCR_AREA', 'INT2JT')) {
            $codeBytes += $areas[$name].Size
        }
    }
    Write-Host ''
    Write-Host 'FX2LP memory size report (bytes)'
    Write-Host ('  Application CODE: {0,6} / {1} ({2:F1}%)' -f $codeBytes, 15360, (100.0 * $codeBytes / 15360))
    foreach ($region in @(@{Name = 'DSCR_AREA'; Limit = 256}, @{Name = 'INT2JT'; Limit = 256})) {
        if ($areas.ContainsKey($region.Name)) {
            Write-Host ('  {0,-16}: {1,6} / {2}' -f $region.Name, $areas[$region.Name].Size, $region.Limit)
        }
    }
    if ($memory -match '(?m)^\s*EXTERNAL RAM\s+(?:0x[0-9a-fA-F]+\s+0x[0-9a-fA-F]+\s+)?(\d+)\s+(\d+)\s*$') {
        $used = [int]$Matches[1]
        $capacity = [int]$Matches[2]
        Write-Host ('  XDATA           : {0,6} / {1} ({2:F1}%)' -f $used, $capacity, (100.0 * $used / $capacity))
    }
    if ($memory -match 'Stack starts at:\s*(0x[0-9a-fA-F]+).*?with\s+(\d+)\s+bytes available') {
        Write-Host ('  Stack available : {0} bytes, starts at {1} (not measured runtime usage)' -f $Matches[2], $Matches[1])
    }
    Write-Host '  CODE and XDATA share physical RAM; fixed regions are reported separately.'
    Write-Host '  Allocation totals do not verify address overlap or runtime stack depth.'
}
$objects = @()
# Extract the Designer data without compiling its Keil-specific support code.
$designerSource = Get-Content -LiteralPath "$PSScriptRoot\gpif_waveform.c" -Raw
$generatedData = @('#include "gpif_waveform.h"', '')
foreach ($array in @(@{ Name = 'WaveData'; Size = 128 }, @{ Name = 'InitData'; Size = 7 })) {
    $pattern = '(?s)const\s+char\s+xdata\s+' + $array.Name + '\s*\[\s*' + $array.Size + '\s*\]\s*=\s*\{(?<data>.*?)\}\s*;'
    $match = [regex]::Match($designerSource, $pattern)
    if (-not $match.Success) { throw "Cannot extract $($array.Name) from gpif_waveform.c" }
    $data = [regex]::Replace($match.Groups['data'].Value, '(?s)/\*.*?\*/|//[^\r\n]*', '')
    $values = @($data.Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' })
    if ($values.Count -ne $array.Size) { throw "Expected $($array.Size) bytes in $($array.Name), found $($values.Count)" }
    foreach ($value in $values) {
        if ($value -notmatch '^0[xX][0-9a-fA-F]{1,2}$') { throw "Invalid byte in $($array.Name): $value" }
    }
    $generatedData += "__xdata BYTE $($array.Name)[$($array.Size)] = {"
    $generatedData += '    ' + ($values -join ', ')
    $generatedData += '};'
}
$dataSource = Join-Path $build 'gpif_waveform_data.c'
Set-Content -LiteralPath $dataSource -Value $generatedData -Encoding ascii
Invoke-Tool 'sdcc.exe' @('-mmcs51', '-I', "$library\include", '-I', $PSScriptRoot, '-c', $dataSource, '-o', "$build\gpif_waveform_data.rel")
foreach ($name in @('serial','i2c','delay','setupdat','gpif','eputils')) {
    $output = Join-Path $libBuild ($name + '.rel')
    Invoke-Tool 'sdcc.exe' @('-mmcs51', '-I', "$library\include", '-c', "$library\lib\$name.c", '-o', $output)
    $objects += $output
}
foreach ($source in Get-ChildItem "$library\lib\interrupts" -Filter '*.c') {
    $output = Join-Path $libBuild ($source.BaseName + '.rel')
    Invoke-Tool 'sdcc.exe' @('-mmcs51', '-I', "$library\include", '-c', $source.FullName, '-o', $output)
    $objects += $output
}
$usbav = Join-Path $libBuild 'usbav.rel'
Invoke-Tool 'sdas8051.exe' @('-losg', $usbav, "$library\lib\usbav.a51")
$objects += $usbav
$archive = Join-Path $libBuild 'fx2.lib'
# Remove only the generated archive so obsolete members cannot survive a rebuild.
if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive }
Invoke-Tool 'sdar.exe' (@('-rc', $archive) + $objects)
Invoke-Tool 'sdcc.exe' @('-mmcs51', '-I', "$library\include", '-c', "$PSScriptRoot\firmware.c", '-o', "$build\firmware.rel")
Invoke-Tool 'sdas8051.exe' @('-losg', "$build\dscr.rel", "$PSScriptRoot\dscr.a51")
Invoke-Tool 'sdcc.exe' @('-mmcs51', '-o', "$build\firmware.ihx", "$build\firmware.rel", "$build\gpif_waveform_data.rel", "$build\dscr.rel", $archive, '--code-size', '0x3c00', '--xram-size', '0x0200', '--xram-loc', '0x3c00', '-Wl-bDSCR_AREA=0x3e00', '-Wl-bINT2JT=0x3f00')
Copy-Item -LiteralPath "$build\firmware.ihx" -Destination "$build\firmware.hex" -Force
Write-Host "Built $build\firmware.hex"
Invoke-SizeReport -BuildDirectory $build
