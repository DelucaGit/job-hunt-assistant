$ErrorActionPreference = "Stop"

$task = Get-ScheduledTask -TaskPath "\JobHuntAssistant\" -TaskName "DailyRun" -ErrorAction SilentlyContinue

if ($null -eq $task) {
    Write-Host "No scheduled task \JobHuntAssistant\DailyRun to remove."
    exit 0
}

Unregister-ScheduledTask -TaskPath "\JobHuntAssistant\" -TaskName "DailyRun" -Confirm:$false
Write-Host "Removed the scheduled task \JobHuntAssistant\DailyRun."
