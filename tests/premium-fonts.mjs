import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {brotliDecompressSync} from "node:zlib";
import {createHash} from "node:crypto";

// Independent WOFF2 metadata inspection: decompress tables, without a font runtime dependency.
const tags="cmap head hhea hmtx maxp name OS/2 post cvt_ fpgm glyf loca prep CFF_ VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG_ sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill".split(" ").map(t=>t.replace("_"," "));
function inspect(path){
  const b=readFileSync(path);
  assert.equal(b.toString("ascii",0,4),"wOF2");
  assert.equal(b.readUInt32BE(8),b.length);
  let p=48,offset=0;
  const directory=[];
  function uint(){let n=0;for(let i=0;i<5;i++){const x=b[p++];n=n*128+(x&127);if(!(x&128))return n;}throw Error("Invalid base128");}
  for(let i=0;i<b.readUInt16BE(12);i++){
    const flags=b[p++],index=flags&63,version=flags>>6;
    const tag=index===63?b.toString("ascii",p,p+=4):tags[index];
    const original=uint();
    const transformed=tag==="glyf"||tag==="loca"?version!==3:version!==0;
    const length=transformed?uint():original;
    directory.push({tag,offset,length});offset+=length;
  }
  const decoded=brotliDecompressSync(b.subarray(p,p+b.readUInt32BE(20)));
  assert.equal(decoded.length,offset);
  const table=tag=>{const d=directory.find(e=>e.tag===tag);return d&&decoded.subarray(d.offset,d.offset+d.length);};
  const os=table("OS/2"),fvar=table("fvar"),name=table("name");
  const names={};
  for(let i=0;i<name.readUInt16BE(2);i++){
    const pos=6+12*i,platform=name.readUInt16BE(pos),id=name.readUInt16BE(pos+6);
    if(![1,2,16,17].includes(id)||platform!==3)continue;
    let text=name.subarray(name.readUInt16BE(4)+name.readUInt16BE(pos+10),name.readUInt16BE(4)+name.readUInt16BE(pos+10)+name.readUInt16BE(pos+8));
    if(text.length%2)continue;
    names[id]=Buffer.from(text).swap16().toString("utf16le");
  }
  const axes=[];
  if(fvar)for(let i=0;i<fvar.readUInt16BE(8);i++){
    const off=fvar.readUInt16BE(4)+i*fvar.readUInt16BE(10);
    axes.push({tag:fvar.toString("ascii",off,off+4),min:fvar.readInt32BE(off+4)/65536,default:fvar.readInt32BE(off+8)/65536,max:fvar.readInt32BE(off+12)/65536});
  }
  return {path,bytes:b.length,sha256:createHash("sha256").update(b).digest("hex"),names,weightClass:os.readUInt16BE(4),axes};
}
const results=[...[400,500,600,700,800].map(w=>"web/plus-jakarta-sans-"+w+".woff2"),"web/ibm-plex-mono-500.woff2","web/ibm-plex-mono-600.woff2"].map(inspect);
for(const [i,weight] of [400,500,600,700,800].entries()){
  assert.match(JSON.stringify(results[i].names),/Plus Jakarta Sans/);
  assert.equal(results[i].weightClass,weight);
  assert.equal(results[i].axes.length,0,"Static face; no variable axis");
}
for(const [i,weight] of [[5,500],[6,600]]){
  assert.match(JSON.stringify(results[i].names),/IBM Plex Mono/);
  assert.equal(results[i].weightClass,weight);
  assert.equal(results[i].axes.length,0);
}
assert.equal(new Set(results.map(r=>r.sha256)).size,7);
const official=["5656ea76c125a113771580ae692ae989e7ec5a15","813623b61265065a342f6755a7d23e5b0f7cd7ad","1ee032da8b66eb3dc026eaeb2aed217a69ecd174","c837ead1533e44acdc11cf6a0e91324793464a8b","16e7e053e6d325063e0fabb8c427fe829d5624b7"];
for(const [i,expected] of official.entries()){const bytes=readFileSync(results[i].path);const sha=createHash("sha1").update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest("hex");assert.equal(sha,expected);results[i].sourceBlobSHA1=sha;results[i].source="https://github.com/tokotype/PlusJakartaSans/tree/master/fonts/webfonts";}

for(const path of ["web/plus-jakarta-sans-license.txt","web/ibm-plex-mono-license.txt"])assert.match(readFileSync(path,"utf8"),/SIL OPEN FONT LICENSE/i);
mkdirSync("reports/typography-final",{recursive:true});
writeFileSync("reports/typography-final/font-metadata.json",JSON.stringify(results,null,2)+"\n");
console.log(JSON.stringify(results,null,2));
