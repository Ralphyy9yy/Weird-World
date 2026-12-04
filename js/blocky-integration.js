/* Original Blocky World is a separate collection, never streamed into Weird World. */
(()=>{
 const W=WWWorlds,base=W.buildRealm;
 W.MAP_ROUTES=[];
 W.buildRealm=(...args)=>{
  const world=base(...args);
  world.waterHeight=()=>null;
  world.nativeBlocked=()=>false;
  world.updateImported=()=>{};
  // Compatibility for map captures and diagnostics; no hidden imported destinations.
  world.imported={catalog:[],zones:new Map(),status:{loads:0,unloads:0,pending:false},bridges:[],gates:[],ground:()=>-999,load:()=>null};
  return world;
 };
})();
