// Arabic lab: the Windows app around the web app. The page talks to it through shared/shim.js.
// It does what macapp/ does on the Mac, except scoring speech: Windows has no Arabic speech recognition, so there the
// page records the learner and plays it back. Speech uses the Arabic voice installed in Windows, through the page.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;

namespace ArabicLab
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            using (var one = new Mutex(true, "ArabicLab.app", out var first))
            {
                if (!first) { Native.ShowRunning(); return; }
                Native.SetCurrentProcessExplicitAppUserModelID(Reminders.AppId);   // the same as the shortcut's, so the taskbar shows one icon
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new Main());
            }
        }
    }

    static class Native
    {
        [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int how);
        [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [System.Runtime.InteropServices.DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int what, ref int value, int size);
        [System.Runtime.InteropServices.DllImport("shell32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] public static extern int SetCurrentProcessExplicitAppUserModelID(string id);
        public static void ShowRunning()
        {
            var me = Process.GetCurrentProcess();
            var other = Process.GetProcessesByName(me.ProcessName).FirstOrDefault(p => p.Id != me.Id && p.MainWindowHandle != IntPtr.Zero);
            if (other == null) return;
            if (IsIconic(other.MainWindowHandle)) ShowWindow(other.MainWindowHandle, 9);
            SetForegroundWindow(other.MainWindowHandle);
        }
        public static void DarkTitle(IntPtr h, bool dark) { int v = dark ? 1 : 0; try { DwmSetWindowAttribute(h, 20, ref v, 4); } catch { } }
    }

    static class Json
    {
        static readonly JavaScriptSerializer S = new JavaScriptSerializer { MaxJsonLength = int.MaxValue, RecursionLimit = 200 };
        public static string Write(object o) { lock (S) return S.Serialize(o); }
        public static Dictionary<string, object> Read(string s) { lock (S) return S.Deserialize<Dictionary<string, object>>(s); }
    }

    // Small choices the app remembers, next to the page's own data but apart from it.
    static class Settings
    {
        public static readonly string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Arabic lab");
        static readonly string file = Path.Combine(Home, "settings.json");
        static Dictionary<string, object> all;
        static Dictionary<string, object> All { get { if (all == null) { try { all = Json.Read(File.ReadAllText(file)); } catch { } all = all ?? new Dictionary<string, object>(); } return all; } }
        public static string Get(string k) => All.TryGetValue(k, out var v) ? v as string : null;
        public static void Set(string k, string v)
        {
            if (v == null) All.Remove(k); else All[k] = v;
            try { Directory.CreateDirectory(Home); File.WriteAllText(file, Json.Write(All)); } catch { }
        }
        // The Anthropic key, locked to this Windows account.
        public static string Key
        {
            get { try { var v = Get("Key"); return v == null ? null : Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(v), null, DataProtectionScope.CurrentUser)); } catch { return null; } }
            set { Set("Key", value == null ? null : Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(value), null, DataProtectionScope.CurrentUser))); }
        }
    }

    // Progress sync: one JSON file in a folder the person picks. The page (E.initSync in js/engine.js) reads it when the app
    // opens or comes to the front, merges, and writes it back after changes. The drive's own app does the uploading.
    static class Sync
    {
        public const string FileName = "Arabic lab progress.json";
        public class Place { public string id, name, detail, root; }
        public static string Folder { get => Settings.Get("SyncFolder"); set => Settings.Set("SyncFolder", value); }
        public static string FilePath => Folder == null ? null : Path.Combine(Folder, FileName);

        // Cloud drives already set up on this PC.
        public static List<Place> Places()
        {
            var all = new List<Place>(); var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            void Add(string id, string name, string detail, string root)
            {
                if (string.IsNullOrEmpty(root) || !Directory.Exists(root) || all.Any(p => Same(p.root, root))) return;
                all.Add(new Place { id = id, name = name, detail = detail, root = root });
            }
            Add("icloud", "iCloud Drive", "", Path.Combine(home, "iCloudDrive"));
            // Google Drive is either its own drive letter, or a "My Drive" folder in the person's own folder.
            foreach (var d in DriveInfo.GetDrives())
                try { if (d.IsReady && d.VolumeLabel.Contains("Google Drive")) Add("GoogleDrive-" + d.Name[0], "Google Drive", d.VolumeLabel.Replace("Google Drive", "").Trim(' ', '-'), Path.Combine(d.Name, "My Drive")); } catch { }
            Add("GoogleDrive", "Google Drive", "", Path.Combine(home, "My Drive"));
            Add("OneDrive", "OneDrive", "", Environment.GetEnvironmentVariable("OneDriveConsumer"));
            Add("OneDrive-work", "OneDrive", "Work or school", Environment.GetEnvironmentVariable("OneDriveCommercial"));
            Add("OneDrive-other", "OneDrive", "", Environment.GetEnvironmentVariable("OneDrive"));
            foreach (var at in new[] { Environment.SpecialFolder.ApplicationData, Environment.SpecialFolder.LocalApplicationData })
                try
                {
                    foreach (var kv in Json.Read(File.ReadAllText(Path.Combine(Environment.GetFolderPath(at), "Dropbox", "info.json"))))
                        Add("Dropbox-" + kv.Key, "Dropbox", kv.Key == "personal" ? "" : "Work", (kv.Value as Dictionary<string, object>)?["path"] as string);
                }
                catch { }
            return all;
        }
        static bool Same(string a, string b) => string.Equals(a.TrimEnd('\\'), b.TrimEnd('\\'), StringComparison.OrdinalIgnoreCase);
        static bool Inside(string f, string root) => (f.TrimEnd('\\') + "\\").StartsWith(root.TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase);
        public static object Describe()
        {
            var places = Places(); var now = Folder == null ? null : places.FirstOrDefault(p => Inside(Folder, p.root));
            return new { current = Folder == null ? "" : now?.id ?? "folder", name = Folder == null ? "" : now?.name ?? Path.GetFileName(Folder.TrimEnd('\\')), places = places.Select(p => new { p.id, p.name, p.detail }).ToArray() };
        }
        // Answers null only when there is no saved copy yet. A copy that can't be read is an error, so the page doesn't write over it.
        public static string Read()
        {
            if (Folder == null) return null;
            if (!Directory.Exists(Folder)) throw new Exception("folder missing");
            if (!File.Exists(FilePath)) return null;
            string text; using (var s = new FileStream(FilePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) using (var r = new StreamReader(s, Encoding.UTF8)) text = r.ReadToEnd();
            if (text == "") throw new Exception("read failed");
            return text;
        }
        // Written into the same file rather than swapped for a new one: Google Drive would count a new file as a different
        // document, and the Android app would go on reading the old one.
        public static bool Write(string text)
        {
            if (Folder == null || !Directory.Exists(Folder)) return false;
            var data = new UTF8Encoding(false).GetBytes(text);
            using (var s = new FileStream(FilePath, FileMode.OpenOrCreate, FileAccess.Write, FileShare.Read)) { s.Write(data, 0, data.Length); s.SetLength(data.Length); s.Flush(true); }
            return true;
        }
    }

    // Daily copies of the progress, as files (the page side is js/backups.js, which decides what to keep). They are in AppData\Local\Arabic lab\Backups,
    // and also in a Backups folder next to the synced file if there is one. Only names the page makes are ever listed, read, changed or removed.
    static class Backups
    {
        static readonly System.Text.RegularExpressions.Regex Ours = new System.Text.RegularExpressions.Regex(@"^Arabic lab [0-9]{4}-[0-9]{2}-[0-9]{2}(?: at [0-9]{2}\.[0-9]{2}\.[0-9]{2} [a-z]+)?\.json\z");
        static string Home => Path.Combine(Settings.Home, "Backups");
        static string Far => Sync.Folder == null ? null : Path.Combine(Sync.Folder, "Backups");
        static IEnumerable<string> Names(string dir) { try { return dir != null && Directory.Exists(dir) ? Directory.GetFiles(dir, "*.json").Select(Path.GetFileName).Where(n => Ours.IsMatch(n)).ToArray() : new string[0]; } catch { return new string[0]; } }
        public static string[] List() => Names(Home).Union(Names(Far)).ToArray();
        static string At(string dir, string name) { if (name == null || !Ours.IsMatch(name)) throw new Exception("bad name"); return Path.Combine(dir, name); }
        public static string Read(string name)
        {
            var near = At(Home, name); if (File.Exists(near)) return File.ReadAllText(near, Encoding.UTF8);
            if (Far == null) throw new Exception("read failed");
            return File.ReadAllText(At(Far, name), Encoding.UTF8);
        }
        public static bool Write(string name, string text)
        {
            // Written beside it and then swapped in, so a copy is never half there.
            var to = At(Home, name); Directory.CreateDirectory(Home); var tmp = to + ".new";
            File.WriteAllText(tmp, text, new UTF8Encoding(false)); if (File.Exists(to)) File.Delete(to); File.Move(tmp, to);
            // The cloud copy is an extra one, so a drive that is offline doesn't count as a failure.
            if (Far != null) try { Directory.CreateDirectory(Far); File.WriteAllText(At(Far, name), text, new UTF8Encoding(false)); } catch { }
            return true;
        }
        public static bool Remove(string name) { foreach (var d in new[] { Home, Far }) if (d != null) try { File.Delete(At(d, name)); } catch { } return true; }
    }

    // The study reminder. The page (js/habit.js) works out the next few, one a day at most, and Windows keeps them and shows them
    // at their time, also when the app is closed. The ID must match the Start menu shortcut's in setup.iss.
    static class Reminders
    {
        public const string AppId = "ArabicLab.App";
        static ToastNotifier Notifier => ToastNotificationManager.CreateToastNotifier(AppId);
        // Until an app has shown its first notification Windows has no setting for it, and says so with this error.
        public static bool Allowed()
        {
            try { return Notifier.Setting == NotificationSetting.Enabled; } catch (Exception e) when ((uint)e.HResult == 0x80070490) { return true; }
        }
        public static bool Set(System.Collections.IEnumerable list)
        {
            var n = Notifier;
            foreach (var old in n.GetScheduledToastNotifications()) n.RemoveFromSchedule(old);
            foreach (Dictionary<string, object> r in list)
            {
                var x = new XmlDocument();
                x.LoadXml("<toast activationType=\"protocol\" launch=\"arabiclab:open\"><visual><binding template=\"ToastGeneric\"><text/><text/></binding></visual></toast>");
                var t = x.GetElementsByTagName("text"); t[0].InnerText = (string)r["title"]; t[1].InnerText = (string)r["body"];
                var at = DateTimeOffset.FromUnixTimeMilliseconds(Convert.ToInt64(r["at"]));
                // A computer that was off shows a missed one for the rest of that part of the day, not the next morning.
                n.AddToSchedule(new ScheduledToastNotification(x, at) { ExpirationTime = at.AddHours(3) });
            }
            return true;
        }
    }

    // New versions are on the repository's Releases page. The Windows file is added a few minutes after each release, so a
    // release without it yet doesn't count.
    static class Updates
    {
        const string Repo = "m1mcr/arabic-lab", Asset = "Arabic-lab-Windows-Setup.exe";
        public const string Page = "https://github.com/" + Repo + "/releases/latest";
        public static int Current => typeof(Updates).Assembly.GetName().Version.Minor;
        public static async Task<KeyValuePair<int, string>?> Latest(HttpClient http)
        {
            try
            {
                var j = Json.Read(await http.GetStringAsync("https://api.github.com/repos/" + Repo + "/releases/latest"));
                var n = int.Parse(new string(((string)j["tag_name"]).Where(char.IsDigit).ToArray()));
                var url = ((System.Collections.ArrayList)j["assets"]).Cast<Dictionary<string, object>>().Where(a => (string)a["name"] == Asset).Select(a => (string)a["browser_download_url"]).FirstOrDefault();
                return new KeyValuePair<int, string>(url == null ? 0 : n, url);
            }
            catch { return null; }
        }
    }

    class Main : Form
    {
        const string Origin = "https://arabiclab.example";
        static readonly HttpClient http = new HttpClient { Timeout = TimeSpan.FromSeconds(180) };
        WebView2 web = new WebView2 { Dock = DockStyle.Fill };
        readonly MenuStrip menu = new MenuStrip();
        string at;       // the page on screen, to come back to after a crash
        bool stopped; List<DateTime> stops = new List<DateTime>();
        string picked;   // the last review sheet chosen; linked once the page has read it

        public Main()
        {
            Text = "Arabic lab"; AutoScaleMode = AutoScaleMode.Dpi;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            MinimumSize = new Size(400, 600); StartPosition = FormStartPosition.CenterScreen;
            Controls.Add(web); BuildMenu(); Controls.Add(menu); MainMenuStrip = menu;
            Shown += (s, e) => { if (WindowState == FormWindowState.Normal) Bounds = Rectangle.Intersect(Bounds, Screen.FromControl(this).WorkingArea); };
            ClientSize = new Size(1200, 860); Restore();
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
            http.DefaultRequestHeaders.UserAgent.ParseAdd("ArabicLab");
            Shown += async (s, e) => { await Start(); await Task.Delay(4000); await CheckUpdates(true); };
            // Pick up progress saved on another device when the app comes to the front.
            Activated += (s, e) => Run("window.AL && AL.E && AL.E.initSync && AL.E.initSync()");
            FormClosing += (s, e) => { var b = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds; Settings.Set("Window", $"{b.X},{b.Y},{b.Width},{b.Height},{(WindowState == FormWindowState.Maximized ? 1 : 0)}"); };
        }
        void Restore()
        {
            try
            {
                var v = (Settings.Get("Window") ?? "").Split(',').Select(int.Parse).ToArray(); var b = new Rectangle(v[0], v[1], v[2], v[3]);
                if (!Screen.AllScreens.Any(s => s.WorkingArea.IntersectsWith(b))) return;
                StartPosition = FormStartPosition.Manual; Bounds = b; if (v[4] == 1) WindowState = FormWindowState.Maximized;
            }
            catch { }
        }

        async Task Start()
        {
            try
            {
                await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, Path.Combine(Settings.Home, "Page")));
            }
            catch (WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show(this, "Arabic lab needs Microsoft Edge WebView2, which this PC doesn’t have yet. It’s free, from Microsoft.\n\nOpen the download page? Install it, then open Arabic lab again.", Text, MessageBoxButtons.OKCancel) == DialogResult.OK) Open("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
                Close(); return;
            }
            var core = web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("arabiclab.example", Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "web"), CoreWebView2HostResourceAccessKind.Deny);
            core.Settings.IsStatusBarEnabled = false;
            core.WebMessageReceived += OnMessage;
            // Web links open in the person's own browser; only the app itself opens here.
            core.NavigationStarting += (s, e) => { if (!Ours(e.Uri)) { e.Cancel = true; Open(e.Uri); } };
            core.NewWindowRequested += (s, e) => { e.Handled = true; Open(e.Uri); };
            core.PermissionRequested += (s, e) => { if (Ours(e.Uri) && (e.PermissionKind == CoreWebView2PermissionKind.Microphone || e.PermissionKind == CoreWebView2PermissionKind.Camera || e.PermissionKind == CoreWebView2PermissionKind.ClipboardRead)) e.State = CoreWebView2PermissionState.Allow; };
            core.SourceChanged += (s, e) => { if (Ours(core.Source)) at = core.Source; };
            core.NavigationCompleted += (s, e) => { if (stopped && e.IsSuccess) { stopped = false; Run("window.AL && AL.report && AL.report.note('The page stopped and was opened again')"); } };
            // Not from inside WebView2's own call: the page's control may have to be replaced.
            core.ProcessFailed += (s, e) => { var kind = e.ProcessFailedKind; if (kind == CoreWebView2ProcessFailedKind.RenderProcessExited || kind == CoreWebView2ProcessFailedKind.BrowserProcessExited) BeginInvoke(new Action(() => Recover(kind == CoreWebView2ProcessFailedKind.BrowserProcessExited))); };
            string shim; using (var r = new StreamReader(typeof(Main).Assembly.GetManifestResourceStream("shim.js"))) shim = r.ReadToEnd();
            await core.AddScriptToExecuteOnDocumentCreatedAsync(shim.Replace("__PLATFORM__", "windows"));
            core.Navigate(at ?? Origin + "/index.html");
        }
        // The page's process ended. The same page is opened again. One that stops again and again is given up for the first page, and then
        // for a question, so that it can't go round for ever. When the whole of WebView2 ended, its control is dead and a new one takes its place.
        async void Recover(bool all)
        {
            try
            {
                stopped = true; stops = stops.Where(t => DateTime.UtcNow - t < TimeSpan.FromMinutes(1)).ToList(); stops.Add(DateTime.UtcNow);
                if (stops.Count > 2) at = null;
                if (stops.Count > 3)
                {
                    if (MessageBox.Show(this, "Arabic lab’s page keeps stopping. Your progress is saved on this PC.\n\nTry again? If it goes on, restart the PC.", Text, MessageBoxButtons.RetryCancel) != DialogResult.Retry) { Close(); return; }
                    stops.Clear();
                }
                if (!all) { if (at != null) web.CoreWebView2.Reload(); else web.CoreWebView2.Navigate(Origin + "/index.html"); return; }
                var old = web; web = new WebView2 { Dock = DockStyle.Fill }; Controls.Remove(old); old.Dispose();
                Controls.Add(web); Controls.SetChildIndex(web, 0); await Start();
            }
            catch (Exception x) { MessageBox.Show(this, "Arabic lab’s page stopped and couldn’t be opened again. Close the app and open it again.\n\n" + x.Message, Text); }
        }
        static bool Ours(string uri) => uri.StartsWith(Origin + "/");
        static void Open(string uri)
        {
            if (Uri.TryCreate(uri, UriKind.Absolute, out var u) && new[] { "http", "https", "mailto", "ms-settings" }.Contains(u.Scheme)) try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); } catch { }
        }
        async void Run(string js) { try { if (web.CoreWebView2 != null) await web.ExecuteScriptAsync(js); } catch { } }

        async void OnMessage(object s, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (!Ours(e.Source)) return;
            var m = Json.Read(e.WebMessageAsJson); var id = m["id"]; string error = null; object value = null;
            // Let this event finish first: a window opened from inside it would block the page.
            await Task.Yield();
            try { value = await Answer((string)m["to"], (string)m["op"], m); } catch (Exception x) { error = string.IsNullOrEmpty(x.Message) ? "failed" : x.Message; }
            Run("window.__alReply && __alReply(" + Json.Write(new Dictionary<string, object> { ["id"] = id, ["value"] = value, ["error"] = error }) + ")");
        }
        static string Str(Dictionary<string, object> m, string k) => m.TryGetValue(k, out var v) ? v as string : null;

        async Task<object> Answer(string to, string op, Dictionary<string, object> m)
        {
            switch (to + " " + op)
            {
                case "ai ok": return Settings.Key != null;
                case "ai msg": return await Ask(Str(m, "prompt"), Convert.ToInt32(m["maxTokens"]), m.TryGetValue("images", out var pics) ? pics as System.Collections.IEnumerable : null);
                case "sync status": return Sync.Folder;
                case "sync places": return await Task.Run(() => Sync.Describe());
                case "sync use": return await Use(Str(m, "place"));
                case "sync choose": return Choose(null);
                case "sync off": Sync.Folder = null; return true;
                case "sync read": return await Task.Run(() => Sync.Read());
                case "sync write": var text = Str(m, "text"); return await Task.Run(() => Sync.Write(text));
                case "sync saveFile":
                    {
                        var name = Path.GetFileName(Str(m, "name")); var ext = Path.GetExtension(name);
                        using (var d = new SaveFileDialog { FileName = name, DefaultExt = ext, Filter = ext.TrimStart('.').ToUpper() + " file|*" + ext })
                        {
                            if (d.ShowDialog(this) != DialogResult.OK) return false;
                            File.WriteAllBytes(d.FileName, Convert.FromBase64String(Str(m, "base64"))); return true;
                        }
                    }
                case "sync reviewOpen":
                    using (var d = new OpenFileDialog { Filter = "Review sheet (PDF or Excel)|*.pdf;*.xlsx" })
                    {
                        if (d.ShowDialog(this) != DialogResult.OK) return null;
                        picked = d.FileName; return new { name = Path.GetFileName(picked), base64 = Convert.ToBase64String(File.ReadAllBytes(picked)) };
                    }
                case "sync reviewLink": if (picked != null) Settings.Set("ReviewFile", picked); return picked != null;
                case "sync reviewName": return File.Exists(Settings.Get("ReviewFile")) ? Path.GetFileName(Settings.Get("ReviewFile")) : null;
                case "sync reviewRead": return File.Exists(Settings.Get("ReviewFile")) ? Convert.ToBase64String(File.ReadAllBytes(Settings.Get("ReviewFile"))) : null;
                case "sync reviewWrite":
                    // Only ever replaces the linked file, never makes a new one. Swapped in whole, so a failure leaves the old one.
                    {
                        var f = Settings.Get("ReviewFile"); if (!File.Exists(f)) return false;
                        var tmp = f + ".new"; File.WriteAllBytes(tmp, Convert.FromBase64String(Str(m, "base64")));
                        try { File.Replace(tmp, f, null); } catch { File.Delete(tmp); throw; }
                        return true;
                    }
                case "backups list": return await Task.Run(() => Backups.List());
                case "backups read": var which = Str(m, "name"); return await Task.Run(() => Backups.Read(which));
                case "backups write": var copy = Str(m, "name"); var all = Str(m, "text"); return await Task.Run(() => Backups.Write(copy, all));
                case "backups remove": var old = Str(m, "name"); return await Task.Run(() => Backups.Remove(old));
                case "remind ask": return Reminders.Allowed();
                case "remind set": return Reminders.Set((System.Collections.IEnumerable)m["list"]);
                case "app info": return new { build = Updates.Current, system = Environment.OSVersion.VersionString, key = Settings.Key != null };
                case "app setKey": return SetKey();
                case "app removeKey": Settings.Key = null; web.Reload(); return true;
                case "app updates": await CheckUpdates(false); return true;
                case "app voice": Open("ms-settings:regionlanguage"); return true;
                case "app colour":
                    {
                        var c = Color.FromArgb(Convert.ToInt32(m["r"]), Convert.ToInt32(m["g"]), Convert.ToInt32(m["b"])); var dark = c.GetBrightness() < 0.5;
                        web.DefaultBackgroundColor = c; BackColor = c; menu.BackColor = c;
                        foreach (ToolStripMenuItem i in menu.Items) i.ForeColor = dark ? Color.Gainsboro : Color.Black;
                        Native.DarkTitle(Handle, dark); return true;
                    }
            }
            throw new Exception("unknown op");
        }

        // Save in an "Arabic lab" folder on a cloud drive. Asks for the folder if it can't be made there.
        async Task<string> Use(string id)
        {
            var p = (await Task.Run(() => Sync.Places())).FirstOrDefault(x => x.id == id); if (p == null) return null;
            var mine = Path.Combine(p.root, "Arabic lab");
            try { await Task.Run(() => Directory.CreateDirectory(mine)); return Sync.Folder = mine; } catch { return Choose(p.root); }
        }
        string Choose(string start)
        {
            using (var d = new FolderBrowserDialog { Description = "Choose a folder that iCloud Drive, Google Drive, OneDrive or Dropbox keeps in sync. Choose the same folder on your other devices.", SelectedPath = start ?? Sync.Folder ?? "" })
                return d.ShowDialog(this) == DialogResult.OK ? Sync.Folder = d.SelectedPath : null;
        }

        // The Talk partner. The same request as the Mac app (AIBridge in macapp/Shared.swift): change both together.
        static async Task<string> Ask(string prompt, int maxTokens, System.Collections.IEnumerable images)
        {
            var key = Settings.Key; if (key == null) throw new Exception("not_granted");
            var req = new HttpRequestMessage(HttpMethod.Post, "https://api.anthropic.com/v1/messages");
            req.Headers.Add("x-api-key", key); req.Headers.Add("anthropic-version", "2026-10-21"); req.Headers.Add("anthropic-beta", "server-side-fallback-2026-07-01");
            object content = prompt;
            var parts = new List<object>();   // a photo to read (js/photo.js)
            if (images != null) foreach (var i in images) parts.Add(new { type = "image", source = new { type = "base64", media_type = "image/jpeg", data = (string)i } });
            if (parts.Count > 0) { parts.Add(new { type = "text", text = prompt }); content = parts; }
            req.Content = new StringContent(Json.Write(new Dictionary<string, object>
            {
                ["model"] = "claude-opus-5-5", ["max_tokens"] = Math.Max(1024, maxTokens + 2000), ["output_config"] = new { effort = "low" },
                ["fallbacks"] = "default", ["messages"] = new[] { new { role = "user", content } }
            }), Encoding.UTF8, "application/json");
            HttpResponseMessage res; try { res = await http.SendAsync(req); } catch (Exception x) { throw new Exception("Network error: " + x.Message); }
            var code = (int)res.StatusCode; Dictionary<string, object> j;
            try { j = Json.Read(Encoding.UTF8.GetString(await res.Content.ReadAsByteArrayAsync())); } catch { throw new Exception("Empty reply (HTTP " + code + ")"); }
            if (code == 429) throw new Exception("rate_limited"); if (code == 401) throw new Exception("not_granted");
            if (code != 200) throw new Exception((j.TryGetValue("error", out var er) ? (er as Dictionary<string, object>)?["message"] as string : null) ?? "HTTP " + code);
            if (j.TryGetValue("stop_reason", out var why) && why as string == "refusal") throw new Exception("The request was declined.");
            return string.Concat(((System.Collections.ArrayList)j["content"]).Cast<Dictionary<string, object>>().Where(b => b["type"] as string == "text").Select(b => b["text"] as string));
        }

        bool SetKey()
        {
            using (var f = new Form { Text = "Turn on the Claude conversation partner", FormBorderStyle = FormBorderStyle.FixedDialog, MinimizeBox = false, MaximizeBox = false, ShowInTaskbar = false, StartPosition = FormStartPosition.CenterParent, AutoScaleMode = AutoScaleMode.Dpi, AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink, Padding = new Padding(16) })
            {
                var box = new TextBox { UseSystemPasswordChar = true, Width = 420, Margin = new Padding(0, 12, 0, 12) };
                var ok = new Button { Text = "Save", DialogResult = DialogResult.OK, AutoSize = true }; var no = new Button { Text = "Cancel", DialogResult = DialogResult.Cancel, AutoSize = true };
                var row = new FlowLayoutPanel { AutoSize = true, FlowDirection = FlowDirection.RightToLeft, Width = 420 }; row.Controls.Add(no); row.Controls.Add(ok);
                var all = new FlowLayoutPanel { AutoSize = true, FlowDirection = FlowDirection.TopDown, Dock = DockStyle.Fill };
                all.Controls.Add(new Label { AutoSize = true, MaximumSize = new Size(420, 0), Text = "Paste an Anthropic API key from console.anthropic.com. It is saved for your Windows account on this PC and only sent to Anthropic. Usage is billed to that account." });
                all.Controls.Add(box); all.Controls.Add(row); f.Controls.Add(all); f.AcceptButton = ok; f.CancelButton = no;
                if (f.ShowDialog(this) != DialogResult.OK || box.Text.Trim() == "") return false;
                Settings.Key = box.Text.Trim(); web.Reload(); return true;
            }
        }

        async Task CheckUpdates(bool quiet)
        {
            var got = await Updates.Latest(http); if (IsDisposed) return;
            if (got == null)
            {
                if (!quiet && MessageBox.Show(this, "Couldn’t check for updates. Open the Releases page to look for a newer version?", Text, MessageBoxButtons.OKCancel) == DialogResult.OK) Open(Updates.Page);
                return;
            }
            int n = got.Value.Key, cur = Updates.Current;
            if (n > cur)
            {
                if (quiet && Settings.Get("SkipBuild") == n.ToString()) return;
                var r = MessageBox.Show(this, $"Build {n} is ready (you have build {cur}).\n\nDownload it now? Then open the downloaded file to update. Your progress is kept." + (quiet ? "\n\nIf you choose No, you won’t be asked again about this version." : ""), "A new version of Arabic lab", MessageBoxButtons.YesNo);
                if (r == DialogResult.Yes) Open(got.Value.Value); else if (quiet) Settings.Set("SkipBuild", n.ToString());
            }
            else if (!quiet) MessageBox.Show(this, $"You’re up to date. Build {cur} is the newest version for Windows.", Text);
        }

        void BuildMenu()
        {
            ToolStripMenuItem Item(string t, Action a, Keys k = Keys.None) { var i = new ToolStripMenuItem(t, null, (s, e) => a()); if (k != Keys.None) i.ShortcutKeys = k; return i; }
            ToolStripMenuItem Top(string t, params ToolStripItem[] items) { var i = new ToolStripMenuItem(t); i.DropDownItems.AddRange(items); menu.Items.Add(i); return i; }
            void Zoom(double by) { if (web.CoreWebView2 != null) web.ZoomFactor = by == 0 ? 1 : Math.Max(0.6, Math.Min(2, web.ZoomFactor + by)); }
            Top("&File", Item("Check for updates…", async () => await CheckUpdates(false)), new ToolStripSeparator(), Item("Exit", Close));
            Top("&Go", new[] { "Path", "Review", "Library", "Talk", "Me" }.Select((t, n) => (ToolStripItem)Item(t, () => Run($"location.hash='{t.ToLower()}'"), Keys.Control | (Keys.D1 + n))).ToArray());
            Top("&View", Item("Reload", () => { if (web.CoreWebView2 != null) web.Reload(); }), new ToolStripSeparator(), Item("Zoom in", () => Zoom(.1)), Item("Zoom out", () => Zoom(-.1)), Item("Actual size", () => Zoom(0)));
            var remove = Item("Remove API key", () => { Settings.Key = null; web.Reload(); });
            Top("&AI", Item("Set Anthropic API key…", () => SetKey()), remove).DropDownOpening += (s, e) => remove.Enabled = Settings.Key != null;
            var show = Item("Show sync file", () => { var f = Sync.FilePath; if (File.Exists(f)) Process.Start("explorer.exe", "/select,\"" + f + "\""); else if (Directory.Exists(Sync.Folder)) Process.Start("explorer.exe", "\"" + Sync.Folder + "\""); });
            var stop = Item("Stop syncing", () => Run("AL.E.saveTo('device').then(() => AL.render())"));
            Top("&Sync", Item("Choose sync folder…", () => Run("AL.E.saveTo('folder').then(() => AL.render())")), show, stop).DropDownOpening += (s, e) => show.Enabled = stop.Enabled = Sync.Folder != null;
            Top("&Help", Item("Report a problem…", () => Run("AL.report.open()")), new ToolStripSeparator(), Item("What’s new", () => Run("location.hash='new'")), Item("Check this PC", () => Run("location.hash='check'")), Item("Copies of your progress", () => Run("location.hash='backups'")));
        }
    }
}
