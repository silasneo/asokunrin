import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = process.cwd();
const MIME = {".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon",".webp":"image/webp"};

async function serve(res, file){
  try{
    const data = await readFile(file);
    res.writeHead(200, {"Content-Type": MIME[extname(file)] || "application/octet-stream"});
    res.end(data); return true;
  }catch{ return false; }
}

createServer(async (req,res)=>{
  const url = new URL(req.url, "http://localhost");
  let path = decodeURIComponent(url.pathname);
  if(path==="/manus-routes.json"){ if(await serve(res, join(ROOT,"public/manus-routes.json"))) return; }
  const clean = normalize(path).replace(/^(\.\.[\/\\])+/, "");
  const direct = join(ROOT, clean);
  if(!clean.includes("..") && await serve(res, direct)) return;
  // SPA fallback: all page routes serve index.html
  await serve(res, join(ROOT,"index.html"));
}).listen(process.env.PORT || 3000, "0.0.0.0", ()=>console.log("asokunrin listening on", process.env.PORT||3000));
