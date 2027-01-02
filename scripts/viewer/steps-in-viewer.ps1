<#
  Takes pictures of Acrobat with the made letter of fixtures/supply-letter.ts, at the steps of the design pictures, for the
  page of scripts/viewer/side-by-side.ts. A test tool under the conditions of D-268, like open-in-viewer.ps1: only made files,
  copies with the read-only mark, nothing saved, no setting or account changed, closed afterwards. It refuses to start while
  Acrobat is open. What Acrobat puts up is cancelled.

    node scripts/viewer/side-by-side.ts --letters=<folder>
    powershell -File scripts/viewer/steps-in-viewer.ps1 -Folder <folder> -Out <folder for the pictures>

  Left out, since each asks for the network, an account, or keeps something: signing ("E-Sign"), the start page with the files
  that were opened last, the assistant, sharing. Nothing of these is clicked. Panels that are opened here are closed again.

  The places that are clicked are those of Acrobat 26 in a window of 2160 by 1350 on a screen at 150%. Look at the pictures.
#>
param([Parameter(Mandatory)][string]$Folder, [Parameter(Mandatory)][string]$Out)
$ErrorActionPreference = 'Stop'
if (Get-Process Acrobat, AcroRd32 -ErrorAction SilentlyContinue) { throw 'Acrobat is open. This script starts and ends its own.' }
. (Join-Path $PSScriptRoot 'viewer-windows.ps1')

# In the picture of the window.
$places = @{ AllTools = 366, 88; Organise = 190, 384; SecondPage = 1080, 366; Stamp = 0.734, 0.558 }
[void](New-Item -ItemType Directory -Force $Out)
$copies = Join-Path $Folder 'copies'
[void](New-Item -ItemType Directory -Force $copies)

function Save-Picture($window, [string]$name) { "$name $([ViewerWindows]::Picture($window, (Join-Path $Out "$name.png"), 11))" }
function Open-Letter([string]$name) {
  $copy = Join-Path $copies $name
  if (Test-Path $copy) { Set-ItemProperty $copy IsReadOnly $false }
  Copy-Item -LiteralPath (Join-Path $Folder $name) $copy -Force
  Set-ItemProperty $copy IsReadOnly $true
  $view = New-Object -ComObject AcroExch.AVDoc
  if (-not $view.Open($copy, '')) { throw "$name did not open" }
  Start-Sleep -Seconds 3
  $script:main = [ViewerWindows]::Frame($process)
  [ViewerWindows]::Behind($main, 2160, 1350)
  Start-Sleep -Seconds 3
  return $view
}

$app = New-Object -ComObject AcroExch.App
try {
  Start-Sleep -Seconds 2
  $process = (Get-Process Acrobat | Sort-Object StartTime -Descending | Select-Object -First 1).Id
  [ViewerWindows]::Watch($process)

  $view = Open-Letter 'letter-marks.pdf'
  $shown = $view.GetAVPageView()
  [void]$shown.ZoomTo(1, 100); Start-Sleep -Seconds 1
  # The words from "Orders" to "Please", by their numbers on the page.
  $script = $view.GetPDDoc().GetJSObject()
  $count = [int](Invoke-Of $script 'getPageNumWords' @(0))
  $words = @(for ($at = 0; $at -lt $count; $at++) { Invoke-Of $script 'getPageNthWord' @(0, $at, $true) })
  $first = [Array]::IndexOf($words, 'Orders'); $last = [Array]::IndexOf($words, 'Please')
  if ($first -lt 0 -or $last -lt $first) { throw 'The words are not there' }
  $list = New-Object -ComObject AcroExch.HiliteList
  [void]$list.Add($first, $last - $first + 1)
  [void]$view.SetTextSelection($shown.GetPage().CreateWordHilite($list)); [void]$view.ShowTextSelect()
  Start-Sleep -Seconds 2
  Save-Picture $main 'D-mark'
  [void]$view.ClearSelection()

  # A thing on the page that is chosen: the stamp of the file stands for the signature.
  [void]$shown.GoTo(1); [void]$shown.ZoomTo(1, 100); Start-Sleep -Seconds 2
  $pane = [ViewerWindows]::PageView($main)
  $sheet = $shown.GetPage().GetSize()
  $point = New-Object -ComObject AcroExch.Point
  $point.X = [int]$sheet.x; $point.Y = 0
  $far = $shown.PointToDevice($point)
  $room = [ViewerWindows]::Size($pane)
  [ViewerWindows]::Click($pane, [int](($room[0] - $far.X) / 2 + $far.X * $places.Stamp[0]), [int]($far.Y * $places.Stamp[1]))
  Start-Sleep -Seconds 2
  Save-Picture $main 'D-sign'
  [void]$view.Close($true)

  $view = Open-Letter 'letter.pdf'
  $shown = $view.GetAVPageView()
  [void]$shown.ZoomTo(1, 100); Start-Sleep -Seconds 1
  Save-Picture $main 'P-read'
  [void]$view.Close($true); Start-Sleep -Seconds 1

  $view = Open-Letter 'letter-6.pdf'
  [void][ViewerWindows]::ClickAt($main, $places.AllTools[0], $places.AllTools[1]); Start-Sleep -Seconds 3
  [void][ViewerWindows]::ClickAt($main, $places.Organise[0], $places.Organise[1]); Start-Sleep -Seconds 4
  [void][ViewerWindows]::ClickAt($main, $places.SecondPage[0], $places.SecondPage[1]); Start-Sleep -Seconds 1
  Save-Picture $main 'D-pages'
  [void]$view.Close($true); Start-Sleep -Seconds 1

  $view = Open-Letter 'letter.pdf'
  # It changes nothing until it is accepted, and it is cancelled.
  [ViewerWindows]::Waits = $true
  [void]$app.MenuItemExecute('AV2ProtectUsingPwdMenuItem'); Start-Sleep -Seconds 4
  $question = [ViewerWindows]::Question()
  if ($question -ne [IntPtr]::Zero) { Save-Picture $question 'D-save'; [ViewerWindows]::Cancel($question) }
  [ViewerWindows]::Waits = $false; Start-Sleep -Seconds 2
  'Put up: ' + (@([ViewerWindows]::Take() | Select-Object -Unique) -join ' // ')
  [void]$view.Close($true)
} finally {
  [ViewerWindows]::Waits = $false
  [void]$app.CloseAllDocs(); [void]$app.Exit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)
  $app = $null; $view = $null; $shown = $null; $script = $null; $point = $null; $sheet = $null; $far = $null; $list = $null
  [GC]::Collect(); [GC]::WaitForPendingFinalizers()
  for ($wait = 0; $wait -lt 20 -and (Get-Process -Id $process -ErrorAction SilentlyContinue); $wait++) { Start-Sleep -Seconds 1 }
  $left = @(Get-Process -Id $process -ErrorAction SilentlyContinue)
  if ($left.Count -gt 0) { $left | Stop-Process -Force; 'Ended by force' }
}
