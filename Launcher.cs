using System;
using System.IO;
using System.Threading;
using System.Windows.Forms;
using System.Diagnostics;
using System.Linq;
class Launcher {
 static string Binary(string name){
  var bundled=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"runtime",name,name+".exe");
  if(File.Exists(bundled))return bundled;
  var dirs=Environment.GetEnvironmentVariable("PATH").Split(';');
  foreach(string d in dirs){
   var dir=d.Trim('"');
   if(!Path.IsPathRooted(dir)||dir.IndexOf(@"\Microsoft\WindowsApps",StringComparison.OrdinalIgnoreCase)>=0)continue;
   var file=Path.Combine(dir,name+".exe");
   if(File.Exists(file))return file;
  }
  throw new Exception(name+".exe unavailable. 请安装 Node.js 20+ 和 Python 3.6+，并配置 PATH。");
 }
 static void Open(string url){
  var f=new[]{Environment.SpecialFolder.ProgramFilesX86,Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.LocalApplicationData}.Select(x=>Path.Combine(Environment.GetFolderPath(x),@"Microsoft\Edge\Application\msedge.exe")).FirstOrDefault(File.Exists);
  if(f==null)Process.Start(url);else Process.Start(f,"--app="+url+" --window-size=1220,914");
 }
 [STAThread] static void Main(string[] args){
  try{
   bool first;
   bool test=args.Contains("--check");
   using(var signal=new EventWaitHandle(false,EventResetMode.AutoReset,test?null:@"Local\CatRelayV23Open",out first)){
    if(!first&&!test){signal.Set();return;}
    var info=new ProcessStartInfo(Binary("node"),"server.js"){CreateNoWindow=true,UseShellExecute=false,WorkingDirectory=AppDomain.CurrentDomain.BaseDirectory,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true};
    info.EnvironmentVariables["RELAY_WINDOW"]="1";if(test)info.EnvironmentVariables["RELAY_OFFLINE_TEST"]="1";
    info.EnvironmentVariables["RELAY_PYTHON"]=Binary("python");
    using(var p=Process.Start(info)){
     string url=p.StandardOutput.ReadLine();
     if(String.IsNullOrEmpty(url)||!url.StartsWith("http://127.0.0.1:"))throw new Exception(p.StandardError.ReadToEnd());
     if(test){
      var check=new ProcessStartInfo(Binary("python"),"-X utf8 -c \"import sqlite3,json,hashlib,sys;assert sys.version_info >= (3,6)\""){UseShellExecute=false,CreateNoWindow=true};
      using(var py=Process.Start(check)){py.WaitForExit();p.Kill();p.WaitForExit();if(py.ExitCode!=0)throw new Exception("Python environment unavailable");}
      return;
     }
     Application.EnableVisualStyles();
     using(var tray=new NotifyIcon())
     using(var timer=new System.Windows.Forms.Timer()){
      tray.Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
      tray.Text="Cat Relay · 猫猫接力";tray.Visible=true;
      tray.DoubleClick+=(o,e)=>Open(url);
      tray.BalloonTipClicked+=(o,e)=>Open(url);
      var menu=new ContextMenuStrip();
      menu.Items.Add("工作台 / Open",null,(o,e)=>Open(url));
      menu.Items.Add("退出 / Quit",null,(o,e)=>{if(!p.HasExited)p.StandardInput.WriteLine("quit");});
      tray.ContextMenuStrip=menu;
      var notices=new System.Collections.Concurrent.ConcurrentQueue<string>();
      var pump=new Thread(()=>{try{string line;while((line=p.StandardOutput.ReadLine())!=null)if(line.StartsWith("NOTICE "))notices.Enqueue(line);}catch(IOException){}});
      pump.IsBackground=true;pump.Start();
      p.BeginErrorReadLine();
      timer.Interval=400;
      timer.Tick+=(o,e)=>{
       if(p.HasExited){Application.ExitThread();return;}
       if(signal.WaitOne(0))Open(url);
       string line;
       if(notices.TryDequeue(out line)){
        string[] parts=line.Split(' ');if(parts.Length!=4)return;
        bool en=parts[3]=="en";
        var title=parts[1]=="0"?"Cat Relay":(en?"Project ":"项目 ")+parts[1];
        var message=parts[2]=="running"?"请先停止运行中的项目 / Stop active projects first":
          parts[2]=="complete"?(en?"Review passed":"验收通过，任务已完成"):
          parts[2]=="limit"?(en?"Round limit reached":"达到轮数上限，请检查进度"):
          parts[2]=="budget"?(en?"Time limit reached":"达到时间上限，已停止派单"):
          parts[2]=="attention"?(en?"Needs your attention":"接力暂停，需要处理"):
          parts[2]=="stopped"?(en?"Stopped. Progress saved.":"已停止，已保留进度"):(en?"Relay ended. Check the result.":"本次接力结束，请查看结果。");
        tray.ShowBalloonTip(6000,title,message,ToolTipIcon.Info);
       }
      };
      timer.Start();Open(url);Application.Run();tray.Visible=false;
     }
    }
   }
  }catch(Exception e){
   if(!args.Contains("--check"))MessageBox.Show(e.Message,"Cat Relay");else Console.Error.WriteLine(e.Message);
   Environment.Exit(1);
  }
 }
}
