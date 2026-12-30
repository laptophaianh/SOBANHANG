using LibreHardwareMonitor.Hardware;
using TempflowHud.Models;
namespace TempflowHud.Services;
public sealed class HardwareMonitor : IDisposable {
 private readonly Computer computer=new(){IsCpuEnabled=true,IsGpuEnabled=true,IsStorageEnabled=true,IsMotherboardEnabled=true,IsControllerEnabled=true};
 public HardwareMonitor()=>computer.Open();
 public IReadOnlyList<SensorReading> Read(){
  var all=new List<(IHardware hw,ISensor s)>(); foreach(var h in computer.Hardware){h.Update();Collect(h,all);}
  var cpu=Find(all,HardwareType.Cpu,SensorType.Temperature,"CPU Package","Core (Tctl/Tdie)");
  var gpu=Find(all,HardwareType.GpuAmd,SensorType.Temperature,"GPU Core","GPU Temperature")??Find(all,HardwareType.GpuNvidia,SensorType.Temperature,"GPU Core","GPU Temperature")??Find(all,HardwareType.GpuIntel,SensorType.Temperature,"GPU Core");
  var ssd=all.FirstOrDefault(x=>x.hw.HardwareType==HardwareType.Storage&&x.s.SensorType==SensorType.Temperature);
  (IHardware hw,ISensor s)? ram=null;
  var fan=all.FirstOrDefault(x=>x.s.SensorType==SensorType.Fan);
  var vrm=Find(all,HardwareType.Motherboard,SensorType.Temperature,"VRM","MOS");
  var clock=Find(all,HardwareType.Cpu,SensorType.Clock,"CPU Core #1","Bus Speed");
  var power=Find(all,HardwareType.Cpu,SensorType.Power,"CPU Package");
  var hot=all.FirstOrDefault(x=>(x.hw.HardwareType==HardwareType.GpuAmd||x.hw.HardwareType==HardwareType.GpuNvidia||x.hw.HardwareType==HardwareType.GpuIntel)&&x.s.SensorType==SensorType.Temperature&&x.s.Name.Contains("Hot Spot",StringComparison.OrdinalIgnoreCase));
  var rows=new[]{Make("CPU",cpu,"Package","#00D5F5"),Make("GPU",gpu,hot.s==null?"Core temperature":"Hotspot "+Fmt(hot.s),"#FF9A21"),Make("SSD",ssd.s==null?null:ssd,"Drive temperature","#00D5F5"),Make("RAM",ram,"Temperature sensor unavailable","#C66BFF"),Make("FAN",fan.s==null?null:fan,"Fan speed","#48D7D0"),Make("VRM",vrm,"Motherboard sensor","#FF9A21")};
  if(clock.HasValue) rows[0]=rows[0] with{Detail=Fmt(clock.Value.s)+(power.HasValue?"  |  "+Fmt(power.Value.s):"")}; return rows;
 }
 static void Collect(IHardware h,List<(IHardware hw,ISensor s)> a){foreach(var s in h.Sensors)a.Add((h,s));foreach(var sub in h.SubHardware){sub.Update();Collect(sub,a);}}
 static (IHardware hw,ISensor s)? Find(List<(IHardware hw,ISensor s)> a,HardwareType t,SensorType st,params string[] names){foreach(var x in a)if(x.hw.HardwareType==t&&x.s.SensorType==st&&(names.Length==0||names.Any(n=>x.s.Name.Contains(n,StringComparison.OrdinalIgnoreCase))))return x;return null;}
 static SensorReading Make(string n,(IHardware hw,ISensor s)? v,string d,string c)=>v==null?new(n,"N/A",d,c,false):new(n,Fmt(v.Value.s),d,c);
 static string Fmt(ISensor s)=>s.Value==null?"N/A":$"{s.Value.Value:0.#}{(s.SensorType==SensorType.Fan?" RPM":s.SensorType==SensorType.Clock?" MHz":s.SensorType==SensorType.Power?" W":"°C")}";
 public void Dispose()=>computer.Close();
}