/* Keep ZIP buffering, verification and Blob allocation off the UI thread. */
onmessage=async ({data:release})=>{
  let percent=0;
  try{
    const data=new Uint8Array(release.size);
    let pos=0;
    for(const name of release.parts){
      const res=await fetch('download/'+name+'?v='+release.sha256.slice(0,10));
      if(!res.ok) throw Error(res.status);
      function append(part){
        data.set(part,pos);
        pos+=part.length;
        const pct=Math.floor(pos/data.length*100);

        if(pct!==percent){percent=pct;postMessage({pct})}
      }
      if(res.body){
        const reader=res.body.getReader();
        while(true){
          const {done,value}=await reader.read();
          if(done)break;
          append(value);
        }
      }else append(new Uint8Array(await res.arrayBuffer()));
    }
    if(pos!==data.length)throw Error('size');
    if(crypto.subtle){

      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
      if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==release.sha256) throw Error('checksum');
    }
    postMessage({file:new Blob([data],{type:'application/zip'})});
  }catch{postMessage({failed:true})}
};
