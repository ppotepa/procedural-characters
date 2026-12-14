param([Parameter(Mandatory)][int]$BrowserProcessId,[switch]$GpuMemory)
$ErrorActionPreference = 'Stop'
$root = Get-CimInstance Win32_Process -Filter "ProcessId=$BrowserProcessId"
if (!$root) { throw 'Browser process no longer exists' }
$path = $root.ExecutablePath
$processes = @(Get-CimInstance Win32_Process -Filter "Name='$($root.Name)'")
$tree = @($BrowserProcessId)
do {
    $children = @($processes | Where-Object {
        $_.ExecutablePath -eq $path -and $_.ParentProcessId -in $tree -and $_.ProcessId -notin $tree
    } | ForEach-Object ProcessId)
    $tree += $children
} while ($children.Count)
$roles = @{}
foreach ($entry in $processes) {
    if ($entry.ProcessId -notin $tree) { continue }
    $role = 'other'
    if ($entry.ProcessId -eq $BrowserProcessId) { $role = 'browser' }
    elseif ($entry.CommandLine -match '--type=gpu-process\b') { $role = 'gpuProcess' }
    elseif ($entry.CommandLine -match '--type=renderer\b') { $role = 'renderer' }
    $roles[[int]$entry.ProcessId] = $role
}
while (Get-Process -Id $BrowserProcessId -ErrorAction SilentlyContinue) {
    $totals = @{ browser=0L; gpuProcess=0L; renderer=0L; other=0L }
    foreach ($process in Get-Process -Id $tree -ErrorAction SilentlyContinue) {
        $totals[$roles[$process.Id]] += $process.PrivateMemorySize64
    }
    if ($GpuMemory) {
        $totals.gpuDedicated=0L
        $totals.gpuShared=0L
        $totals.gpuCommitted=0L
        $totals.gpuCounterInstances=0L
        foreach ($counter in Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory) {
            if ($counter.Name -match '^pid_(\d+)_' -and [int]$Matches[1] -in $tree) {
                $totals.gpuDedicated += $counter.DedicatedUsage
                $totals.gpuShared += $counter.SharedUsage
                $totals.gpuCommitted += $counter.TotalCommitted
                $totals.gpuCounterInstances++
            }
        }
    }
    [Console]::WriteLine(($totals | ConvertTo-Json -Compress))
    Start-Sleep -Milliseconds 250
}
