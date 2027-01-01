// Session-only safeguards. Reject outbound Node connections and route nonlocal browser HTTP traffic to a closed loopback port.
const net = require("node:net");
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function(...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = typeof first === "object" ? first.host : args[1];
  if (!["127.0.0.1","::1","localhost"].includes(host)) throw new Error("Non-local networking disabled");
  return connect.apply(this,args);
};
if (process.env.LOCAL_BROWSER_ONLY) {
  const pw = require("node:module").createRequire(process.cwd()+"/package.json")("playwright");
  for (const engine of [pw.chromium,pw.webkit,pw.firefox]) {
    for(const method of ["launch","launchPersistentContext"]) {
      const orig=engine[method].bind(engine);
      engine[method]=(...args)=>{
        const i=method==="launch"?0:1;
        const options=args[i]||{};
        options.proxy={server:"http://127.0.0.1:1",bypass:"127.0.0.1,localhost"};
        if (engine===pw.chromium) options.args=[...(options.args||[]),"--disable-background-networking","--disable-component-update","--disable-sync","--disable-breakpad","--metrics-recording-only"];
        if (engine===pw.firefox) options.firefoxUserPrefs={"toolkit.telemetry.enabled":false,"datareporting.healthreport.uploadEnabled":false};
        args[i]=options;
        return orig(...args);
      };
    }
  }
}
