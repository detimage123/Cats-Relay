using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading;
using System.Diagnostics;
using System.Windows.Forms;

class Updater {
    const string Title = "猫猫接力更新 / Cat Relay Update";
    const string App = "Cat-Relay.exe";
    static long[] Parse(string version) {
        Match m = Regex.Match(version, @"^(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$");
        if (!m.Success) throw new Exception("无法识别版本 / Unknown version");
        return new long[]{int.Parse(m.Groups[1].Value),int.Parse(m.Groups[2].Value),
            int.Parse(m.Groups[3].Value),m.Groups[4].Success ? int.Parse(m.Groups[4].Value) : long.MaxValue};
    }
    static bool Newer(string next, string current) {
        long[] a = Parse(next), b = Parse(current);
        for(int i=0;i<a.Length;i++) if(a[i]!=b[i]) return a[i]>b[i];
        return false;
    }
    static void CheckPath(string path) {
        if ((File.GetAttributes(path) & FileAttributes.ReparsePoint)!=0)
            throw new Exception("不支持链接目录 / Linked files or directories are unsupported");
    }
    static void CopyRuntime(string source,string dest) {
        CheckPath(source);
        Directory.CreateDirectory(dest);
        foreach(string f in Directory.GetFiles(source)) {
            CheckPath(f);
            File.Copy(f,Path.Combine(dest,Path.GetFileName(f)));
        }
        foreach(string dir in Directory.GetDirectories(source))
            CopyRuntime(dir,Path.Combine(dest,Path.GetFileName(dir)));
    }
    static void CheckApp(string dir) {
        var info = new ProcessStartInfo(Path.Combine(dir,App),"--check") {
            WorkingDirectory=dir,UseShellExecute=false,CreateNoWindow=true,RedirectStandardError=true
        };
        info.EnvironmentVariables["PATH"]=Environment.SystemDirectory;
        info.EnvironmentVariables.Remove("NODE_OPTIONS");
        info.EnvironmentVariables.Remove("NODE_PATH");
        using(var p=Process.Start(info)) {
            if(!p.WaitForExit(45000)) {p.Kill();throw new Exception("自检超时 / Check timed out");}
            if(p.ExitCode!=0) throw new Exception("新版自检失败 / Runtime check failed");
        }
    }
    static void AssertIdle(bool test) {
        EventWaitHandle handle;
        if(!test && EventWaitHandle.TryOpenExisting(@"Local\CatRelayV23Open",out handle)) {
            handle.Dispose();
            throw new Exception("请先结束接力并从系统托盘退出猫猫接力。\nFinish active relays and quit Cat Relay from the tray first.");
        }
    }
    static void Apply(string root,string shortcut,bool test) {
        AssertIdle(test);
        if(!File.Exists(shortcut)) throw new Exception("未找到安装版快捷方式。便携版请使用 win-x64.zip。\nStart Menu shortcut missing. For portable installations use win-x64.zip.");
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link=shell.CreateShortcut(shortcut);
        string target=Path.GetFullPath((string)link.TargetPath);
        string old=Path.GetDirectoryName(target);
        string from=Path.GetFileName(old);
        if(!String.Equals(Path.GetDirectoryName(old),root,StringComparison.OrdinalIgnoreCase) ||
           !String.Equals(Path.GetFileName(target),App,StringComparison.OrdinalIgnoreCase) ||
           !File.Exists(target) || !File.Exists(Path.Combine(old,"runtime","node","node.exe")) ||
           !File.Exists(Path.Combine(old,"runtime","python","python.exe")))
            throw new Exception("未找到完整安装版 / Installed runtime not found");
        CheckPath(root);
        CheckPath(old);
        string id=Guid.NewGuid().ToString("N");
        string stage=Path.Combine(root,"update-"+id);
        string tempLink=Path.Combine(Path.GetDirectoryName(shortcut),"CatRelay-"+id+".lnk");
        string dest=null;
        bool moved=false, switched=false;
        try {
            using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
            using(var zip=new ZipArchive(input,ZipArchiveMode.Read)) {
                string version;
                using(var r=new StreamReader(zip.GetEntry("updates.js").Open()))
                    version=Regex.Match(r.ReadToEnd(),@"(?m)^const version = '([^']+)'").Groups[1].Value;
                if(!Newer(version,from)) throw new Exception("当前版本相同或更新 / Already up to date");
                dest=Path.Combine(root,version);
                if(Directory.Exists(dest)) throw new Exception("目标版本已存在，未覆盖 / Destination already exists");
                if(!test && MessageBox.Show(from+" → "+version+"\n保留设置、接力记录和旧版。立即更新？\nKeep preferences, history and the old version. Update now?",
                    Title,MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK) return;
                Directory.CreateDirectory(stage);
                foreach(var item in zip.Entries) {
                    string path=Path.GetFullPath(Path.Combine(stage,item.FullName));
                    if(!path.StartsWith(stage+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)
                        ||item.FullName.Contains(":")) throw new Exception("Invalid package");
                    Directory.CreateDirectory(Path.GetDirectoryName(path));
                    item.ExtractToFile(path);
                }
            }
            CopyRuntime(Path.Combine(old,"runtime"),Path.Combine(stage,"runtime"));
            CheckApp(stage);
            AssertIdle(test);
            for(int i=0;;i++) {
                try {Directory.Move(stage,dest);break;}
                catch(IOException) {if(i>=12||Directory.Exists(dest))throw;}
                catch(UnauthorizedAccessException) {if(i>=12)throw;}
                Thread.Sleep(250);
            }
            moved=true;
            string app=Path.Combine(dest,App);
            dynamic next=shell.CreateShortcut(tempLink);
            next.TargetPath=app;
            next.WorkingDirectory=dest;
            next.IconLocation=app+",0";
            next.Save();
            File.Replace(tempLink,shortcut,null);
            switched=true;
            if(!test) Process.Start(app);
        } finally {
            if(File.Exists(tempLink)) File.Delete(tempLink);
            if(!moved && Directory.Exists(stage)) Directory.Delete(stage,true);
            if(moved && !switched) Directory.Move(dest,stage);
        }
    }
    [STAThread] static int Main(string[] args) {
        bool test=args.Length==2 && args[0]=="--verify";
        try {
            Application.EnableVisualStyles();
            string root=test?Path.GetFullPath(args[1]):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","CatRelay");
            string menu=test?root:Environment.GetFolderPath(Environment.SpecialFolder.Programs);
            bool first;
            using(var mutex=new Mutex(true,test?null:@"Local\CatRelayOfflineUpdate",out first)) {
                if(!first)throw new Exception("更新进行中 / Update already running");
                Apply(root,Path.Combine(menu,"Cat Relay.lnk"),test);
            }
            return 0;
        } catch(Exception e) {
            if(test)Console.Error.WriteLine(e.Message);
            else MessageBox.Show(e.Message,Title);
            return 1;
        }
    }
}
