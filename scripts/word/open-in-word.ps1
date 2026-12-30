<#
  Opens Word files in Word, and says what Word said about each (S41, docs/tools/pdf-to-word.md, "In Word").
  A test tool for a computer that has Word. Nothing of the product uses it, and CI never runs it.

    powershell -File scripts/word/open-in-word.ps1 -Folder <folder of .docx> -Out <file.json> [-Match <part of a name>] [-Workers 4] [-Pictures <folder>] [-Pages "1 2"] [-Pdf <folder> [-Seconds 180]]

  By the owner's rule: each file read-only, macros off, nothing saved by Word, no setting of Word changed,
  Word closed afterwards. It refuses to start while Word is open, so it can never close somebody's work.
  A window that Word puts up is written down and closed. That is what a visitor would have met.
  -Pdf writes what Word would print of each file as a PDF, for layout.ts (S42). Nothing else is written then but the list.
  A file that takes longer than -Seconds ends its worker: Word does not come back from some files.
  -Pictures writes the look of the named pages as PNG. Word hands them over in memory and saves nothing.
  Expected to fail: the files of broken-files.ts, which show that a message is seen.
#>
param(
  [Parameter(Mandatory)][string]$Folder,
  [Parameter(Mandatory)][string]$Out,
  [string]$Match = '',
  [int]$Workers = 4,
  [string]$Pictures = '',
  [string]$Pages = '1',
  [string]$Pdf = '',
  [int]$Seconds = 180,
  [string]$ListOfOne = ''
)
$ErrorActionPreference = 'Stop'

if ($ListOfOne -eq '') {
  if (Get-Process winword -ErrorAction SilentlyContinue) { throw 'Word is open. Close it first: this script starts and ends its own.' }
  $files = @(Get-ChildItem -LiteralPath $Folder -Filter *.docx -Recurse | Where-Object { $_.Name -like "*$Match*" } | Sort-Object Length -Descending)
  if ($files.Count -eq 0) { throw 'No .docx there.' }
  $Workers = [Math]::Min($Workers, $files.Count)
  $running = @()
  for ($w = 0; $w -lt $Workers; $w++) {
    $list = "$Out.$w.list"
    $own = for ($i = $w; $i -lt $files.Count; $i += $Workers) { $files[$i].FullName }
    [IO.File]::WriteAllLines($list, [string[]]@($own))
    $arguments = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"", '-Folder', "`"$Folder`"", '-Out', "`"$Out.$w`"", '-ListOfOne', "`"$list`"")
    if ($Pictures) { $arguments += @('-Pictures', "`"$Pictures`"", '-Pages', "`"$Pages`"") }
    if ($Pdf) { $arguments += @('-Pdf', "`"$Pdf`"", '-Seconds', $Seconds) }
    $running += Start-Process powershell -ArgumentList $arguments -PassThru -WindowStyle Hidden -RedirectStandardError "$Out.$w.err"
  }
  $running | Wait-Process
  $all = for ($w = 0; $w -lt $Workers; $w++) {
    if (Test-Path "$Out.$w") { Get-Content "$Out.$w" -Encoding UTF8 }
    $errors = Get-Content "$Out.$w.err" -Raw
    if ($errors) { Write-Host "worker ${w}: $errors" }
    Remove-Item "$Out.$w", "$Out.$w.list", "$Out.$w.err" -ErrorAction SilentlyContinue
  }
  [IO.File]::WriteAllText($Out, '[' + (@($all) -join ",`n") + ']')
  $left = @(Get-Process winword -ErrorAction SilentlyContinue).Count
  "$(@($all).Count) of $($files.Count) files came back. Word processes left: $left"
  exit 0
}

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text; using System.Threading;
public static class WordWindows {
  delegate bool Each(IntPtr window, IntPtr data);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each each, IntPtr data);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, Each each, IntPtr data);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder text, int most);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int most);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")] static extern IntPtr PostMessage(IntPtr window, uint message, IntPtr a, IntPtr b);
  static string Text(IntPtr w) { var s = new StringBuilder(2000); GetWindowText(w, s, 2000); return s.ToString(); }
  static string Kind(IntPtr w) { var s = new StringBuilder(300); GetClassName(w, s, 300); return s.ToString(); }
  public static readonly List<string> Seen = new List<string>();
  static Timer timer; static uint own; static int busy;
  public static void Watch(int process) { own = (uint)process; timer = new Timer(_ => Look(), null, 200, 300); }
  static void Look() {
    if (Interlocked.Exchange(ref busy, 1) == 1) return;
    try {
      EnumWindows((window, data) => {
        uint process; GetWindowThreadProcessId(window, out process);
        if (process != own || !IsWindowVisible(window)) return true;
        string kind = Kind(window);
        if (kind != "#32770" && kind != "NUIDialog" && !kind.StartsWith("bosa_sdm")) return true;
        var parts = new List<string>(); parts.Add(Text(window));
        EnumChildWindows(window, (child, d) => { string t = Text(child); if (t.Length > 0) parts.Add(t); return true; }, IntPtr.Zero);
        lock (Seen) { Seen.Add(kind + ": " + string.Join(" | ", parts.ToArray())); }
        PostMessage(window, 0x0010, IntPtr.Zero, IntPtr.Zero);
        return true;
      }, IntPtr.Zero);
    } finally { busy = 0; }
  }
  static Timer limit;
  /// Ends this Word when one file takes longer, so that a run never hangs unseen.
  public static void Limit(int process, int seconds) { if (limit != null) limit.Dispose(); limit = new Timer(_ => { try { System.Diagnostics.Process.GetProcessById(process).Kill(); } catch {} }, null, seconds * 1000, Timeout.Infinite); }
  public static string[] Take() { lock (Seen) { var all = Seen.ToArray(); Seen.Clear(); return all; } }
}
'@
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Xml -TypeDefinition @'
using System.Collections.Generic; using System.IO; using System.Linq; using System.Xml;
public static class WordText {
  const string W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  static bool IsArabic(char c) { return c >= '\u0620' && c <= '\u064A'; }
  static bool IsLatin(char c) { return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z'); }
  public static Dictionary<string, int> Count(string xml) {
    var all = new Dictionary<string, int> { { "paragraphs", 0 }, { "arabic", 0 }, { "arabicFromLeft", 0 }, { "latinFromRight", 0 } };
    int a = 0, l = 0; bool fromRight = false, inText = false;
    using (var reader = XmlReader.Create(new StringReader(xml))) while (reader.Read()) {
      bool isWord = reader.NamespaceURI == W;
      if (reader.NodeType == XmlNodeType.Element && isWord) {
        if (reader.LocalName == "p") { a = l = 0; fromRight = false; if (reader.IsEmptyElement) all["paragraphs"]++; }
        if (reader.LocalName == "bidi") { var v = reader.GetAttribute("val", W); if (v == null || v == "1" || v == "true") fromRight = true; }
        inText = reader.LocalName == "t" && !reader.IsEmptyElement;
      } else if (inText && (reader.NodeType == XmlNodeType.Text || reader.NodeType == XmlNodeType.SignificantWhitespace)) {
        a += reader.Value.Count(IsArabic); l += reader.Value.Count(IsLatin);
      } else if (reader.NodeType == XmlNodeType.EndElement && isWord) {
        inText = false;
        if (reader.LocalName != "p") continue;
        all["paragraphs"]++;
        if (a > l) { all["arabic"]++; if (!fromRight) all["arabicFromLeft"]++; } else if (a == 0 && l > 0 && fromRight) all["latinFromRight"]++;
      }
    }
    return all;
  }
}
'@

# One start at a time, so that each worker knows which Word is its own.
$mutex = New-Object System.Threading.Mutex($false, 'Local\pdf-tools-open-in-word')
[void]$mutex.WaitOne()
$before = @(Get-Process winword -ErrorAction SilentlyContinue | ForEach-Object Id)
$word = New-Object -ComObject Word.Application
$process = @(Get-Process winword | Where-Object { $before -notcontains $_.Id })[0]
$mutex.ReleaseMutex()
# An export shows how far it is in a window of its own. Closing that one would stop it.
if (-not $Pdf) { [WordWindows]::Watch($process.Id) }
$arabic = [regex]'[\u0620-\u064A]'
$latin = [regex]'[A-Za-z]'
$writer = New-Object IO.StreamWriter($Out, $false, (New-Object Text.UTF8Encoding($false)))
try {
  $word.Visible = $false
  # All: a message must come up, and is written down. An export has nobody who would answer it.
  $word.DisplayAlerts = $(if ($Pdf) { 0 } else { -1 })
  $word.AutomationSecurity = 3    # No macro runs.
  foreach ($file in [IO.File]::ReadAllLines($ListOfOne)) {
    $said = [ordered]@{ name = [IO.Path]::GetFileNameWithoutExtension($file); opened = $false; ms = 0; error = ''; windows = @(); isItself = $false; pages = 0; paragraphs = 0; tables = 0; pictures = 0; arabic = 0; arabicFromLeft = 0; latinFromRight = 0; asked = 0; askedFromLeft = 0; tablesFromRight = 0; lists = @{}; mode = 0 }
    $clock = [Diagnostics.Stopwatch]::StartNew()
    if ($Pdf) { [WordWindows]::Limit($process.Id, $Seconds) }
    $doc = $null
    # FileName, ConfirmConversions, ReadOnly, AddToRecentFiles, ..., OpenAndRepair = false (13th)
    $m = [Type]::Missing
    try {
      $doc = $word.Documents.Open($file, $false, $true, $false, $m, $m, $m, $m, $m, $m, $m, $false, $false)
      $said.opened = $null -ne $doc
    } catch { $said.error = $_.Exception.Message }
    if ($doc) {
      $said.ms = $clock.ElapsedMilliseconds
      # A repaired file comes up as a new document without a place.
      $said.isItself = $doc.FullName -eq $file
      $said.mode = $doc.CompatibilityMode
      $said.pages = $doc.ComputeStatistics(2)
      $said.tables = $doc.Tables.Count
      $said.pictures = $doc.InlineShapes.Count
      foreach ($table in $doc.Tables) { if ($table.TableDirection -eq 0) { $said.tablesFromRight++ } }
      if ($Pdf) {
        [void](New-Item -ItemType Directory -Force $Pdf)
        # A plain string: from Join-Path it comes wrapped, and Word never returns.
        $doc.ExportAsFixedFormat("$Pdf\$($said.name).pdf", 17)
        $doc.Close(0)
        $said.windows = @([WordWindows]::Take())
        $said.total = $clock.ElapsedMilliseconds
        $writer.WriteLine(($said | ConvertTo-Json -Compress -Depth 4)); $writer.Flush()
        continue
      }
      # What Word holds now, in one call. Asking for each paragraph takes minutes in a long file.
      foreach ($pair in [WordText]::Count($doc.Content.WordOpenXML).GetEnumerator()) { $said[$pair.Key] = $pair.Value }
      # The same of the first paragraphs, as Word itself answers.
      $at = 0
      foreach ($paragraph in $doc.Paragraphs) {
        if (++$at -gt 60) { break }
        $text = $paragraph.Range.Text
        if ($arabic.Matches($text).Count -gt $latin.Matches($text).Count) { $said.asked++; if ($paragraph.ReadingOrder -ne 0) { $said.askedFromLeft++ } }
      }
      $at = 0
      foreach ($item in $doc.ListParagraphs) {
        if (++$at -gt 40) { break }
        $shown = $item.Range.ListFormat.ListString
        $kind = if ($shown -match '[\u0660-\u0669]') { 'eastern' } elseif ($shown -match '[\u06F0-\u06F9]') { 'persian' } elseif ($shown -match '[0-9]') { 'western' } elseif ($shown -match '[\u0620-\u064A]') { 'arabic letters' } elseif ($shown -match '[A-Za-z]') { 'latin letters' } else { 'sign' }
        $side = if ($item.ReadingOrder -eq 0) { 'rtl' } else { 'ltr' }
        $said.lists["$side $kind"] = 1 + $said.lists["$side $kind"]
      }
      if ($Pictures) {
        [void](New-Item -ItemType Directory -Force $Pictures)
        $word.Visible = $true
        $doc.ActiveWindow.View.Type = 3
        foreach ($page in $Pages.Split(' ') | ForEach-Object { [int]$_ }) {
          if ($page -gt $said.pages) { continue }
          $bits = [byte[]]$doc.ActiveWindow.Panes(1).Pages($page).EnhMetaFileBits
          $stream = New-Object IO.MemoryStream(, $bits)
          $look = [Drawing.Image]::FromStream($stream)
          $wide = 1100; $high = [int]($wide * $look.Height / $look.Width)
          $picture = New-Object Drawing.Bitmap $wide, $high
          $pen = [Drawing.Graphics]::FromImage($picture); $pen.Clear([Drawing.Color]::White); $pen.InterpolationMode = 'HighQualityBicubic'; $pen.DrawImage($look, 0, 0, $wide, $high)
          $picture.Save((Join-Path $Pictures "$($said.name)-$page.png")); $pen.Dispose(); $picture.Dispose(); $look.Dispose()
        }
        $word.Visible = $false
      }
      $doc.Close(0)
    }
    Start-Sleep -Milliseconds 50
    $said.windows = @([WordWindows]::Take())
    $said.total = $clock.ElapsedMilliseconds
    $writer.WriteLine(($said | ConvertTo-Json -Compress -Depth 4)); $writer.Flush()
  }
} finally {
  if ($writer) { $writer.Close() }
  # So that Word does not write its template on the way out.
  try { $word.NormalTemplate.Saved = $true } catch {}
  try { $word.Quit([ref]0) } catch {}
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
  [GC]::Collect(); [GC]::WaitForPendingFinalizers()
  if (-not $process.WaitForExit(15000)) { Stop-Process -Id $process.Id -Force }
}
