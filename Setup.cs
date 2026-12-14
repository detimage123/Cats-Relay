using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.IO.Compression;
using System.Windows.Forms;
using System.Diagnostics;
using System.Threading;
class Setup {
 [STAThread]static int Main(string[] args){
   bool test=args.Length==2&&args[0]=="--verify";
   try{
    Application.EnableVisualStyles();
    string parent=test?Path.GetFullPath(args[1]):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","CatRelay");
    string dest=Path.Combine(parent,"2.4.0-beta.10");
    if(!test&&MessageBox.Show("安装到当前用户目录，并创建开始菜单快捷方式？\nInstall for this user and create a Start Menu shortcut?\n\n"+dest,"Cat Relay",MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return 0;
    if(Directory.Exists(dest))throw new Exception("目录已存在，未覆盖。 / Folder already exists:\n"+dest);
    Directory.CreateDirectory(parent);
    var staging=Path.Combine(parent,"setup-"+Guid.NewGuid().ToString("N"));
    Directory.CreateDirectory(staging);
    using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
    using(var z=new ZipArchive(input,ZipArchiveMode.Read)){
     foreach(var item in z.Entries){
      string path=Path.GetFullPath(Path.Combine(staging,item.FullName));
      if(!path.StartsWith(staging+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new Exception("Invalid installer entry");
      Directory.CreateDirectory(Path.GetDirectoryName(path));
      item.ExtractToFile(path);
     }
    }
    var info=new ProcessStartInfo(Path.Combine(staging,"Cat-Relay.exe"),"--check"){CreateNoWindow=true,UseShellExecute=false,RedirectStandardError=true};
    info.EnvironmentVariables["PATH"]=Environment.SystemDirectory;
    using(var p=Process.Start(info)){
     if(!p.WaitForExit(45000))throw new Exception("Runtime check timeout");if(p.ExitCode!=0)throw new Exception("Runtime check failed: "+p.StandardError.ReadToEnd());
    }
    for(int attempt=0;;attempt++){
      try{Directory.Move(staging,dest);break;}
      catch(IOException){if(attempt>=12||Directory.Exists(dest))throw;}
      catch(UnauthorizedAccessException){if(attempt>=12)throw;}
      Thread.Sleep(250);
    }
    if(test)return 0;
    var shortcut=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"Cat Relay.lnk");
    var app=Path.Combine(dest,"Cat-Relay.exe");
    dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
    dynamic link=shell.CreateShortcut(shortcut);
    link.TargetPath=app;link.WorkingDirectory=dest;link.IconLocation=app+",0";link.Save();
    Process.Start(app);return 0;
   }catch(Exception e){if(!test)MessageBox.Show(e.Message,"Cat Relay");else Console.Error.WriteLine(e.Message);return 1;}
 }
}
