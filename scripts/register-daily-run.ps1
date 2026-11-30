$ErrorActionPreference = "Stop"

$repo = Split-Path -Parent $PSScriptRoot
$currentUser = "$env:USERDOMAIN\$env:USERNAME"

$action = New-ScheduledTaskAction -Execute (Join-Path $PSScriptRoot "daily-run.cmd") -WorkingDirectory $repo
$dailyAtSeven = New-ScheduledTaskTrigger -Daily -At 07:00
$atLogon = New-ScheduledTaskTrigger -AtLogOn -User $currentUser
$atLogon.Delay = "PT2M"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $currentUser -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskPath "\JobHuntAssistant\" -TaskName "DailyRun" -Action $action -Trigger $dailyAtSeven, $atLogon -Settings $settings -Principal $principal -Force | Out-Null

Write-Host "Registered the scheduled task \JobHuntAssistant\DailyRun: every day at 07:00 and 2 minutes after you log on."
