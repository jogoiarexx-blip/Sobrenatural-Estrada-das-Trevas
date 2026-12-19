import { highlandBlocks, ridgeSegments, ridgeNodes, spanX } from './highlands'
import { budgets } from '../../performance/budgets'

type Position = readonly [number,number,number]
export interface Part {
  at:Position
  scale:Position
  color?:number
  tilt?:number
  flat?:boolean
  yaw?:number
}

// Clip the same centre lines used by the GPS, overlapping only the seams.
// All paving, reflectors and buildings use existing sector batches.
export function furnishHighlands(center:number,pavement:Part[],stripes:Part[],trim:Part[],lights:Part[],posts:Part[],pools:Part[]){
  const half=budgets.sectorSize/2
  const inRow=(z:number)=>z>=center-half && z<center+half
  for(const {from,to} of ridgeSegments){
    const a=ridgeNodes[from],b=ridgeNodes[to]
    const south=Math.min(center+half,a.z),north=Math.max(center-half,b.z)
    if(north>=south)continue
    const slope=(b.x-a.x)/(b.z-a.z),yaw=Math.atan(slope)
    const at=(z:number)=>a.x+(z-a.z)*slope
    const z=(south+north)/2,x=at(z)
    const length=(south-north)*Math.hypot(1,slope)
    pavement.push({at:[x,.025,z-center],scale:[10,length+1.7,1],flat:true,tilt:yaw})
    for(const side of [-1,1]){
      const offset=side*4.58
      trim.push({at:[x+offset*Math.cos(yaw),.05,z-center-offset*Math.sin(yaw)],scale:[.13,.012,length],color:0xeee3c4,yaw})
    }
    for(let t=Math.ceil(north/8)*8;t<south;t+=8){
      stripes.push({at:[at(t),.064,t-center],scale:[.14,.014,3.2],yaw})
      if(t%24 || Math.abs(t+1278)<16 || highlandBlocks.some(block=>t<=block.south+6 && t>=block.north-6)) continue
      for(const side of [-1,1]){
        const edge=at(t)+side*5.65
        posts.push({at:[edge,.48,t-center],scale:[.18,.96,.18]})
        lights.push({at:[edge,.84,t-center],scale:[.21,.16,.21],color:0xffbd56})
      }
    }
  }
  for(const [index,block] of highlandBlocks.entries()){
    for(let z=block.south-10;z>block.north;z-=22){
      if(!inRow(z))continue
      const h=z-center
      posts.push({at:[89.6,2.9,h],scale:[.18,5.8,.18]},{at:[91,5.8,h],scale:[3,.16,.18]})
      lights.push({at:[92.2,5.64,h],scale:[.96,.18,.4],color:0xffd196})
      pools.push({at:[94,.076,h],scale:[10,15,1],flat:true})
    }
    if(!inRow(block.stop)) continue
    const z=block.stop-center
    for(const x of [103,107,111,115]){
      stripes.push({at:[x,.052,z+4.1],scale:[.1,.012,4.4]})
    }
    // Raised island, paired dispensers, illuminated counters and canopy.
    trim.push({at:[116,.13,z],scale:[.95,.26,2.6],color:0xabaca4},
      {at:[116,3.6,z],scale:[7,.35,5.6],color:block.trim})
    posts.push({at:[116,1.85,z],scale:[.25,3.7,.25]})
    for(const d of [-.8,.8]){
      trim.push({at:[116,.94,z+d],scale:[.72,1.52,.72],color:0xa94436},
        {at:[116,1.34,z+d],scale:[.76,.53,.78],color:0x323b41})
      lights.push({at:[115.61,1.36,z+d],scale:[.04,.27,.46],color:0x9fe7db},
        {at:[114,3.37,z+d],scale:[1.7,.12,.26],color:0xffefd4})
    }
    pools.push({at:[113,.082,z],scale:[12,11,1],flat:true})
    const y=[3.5,3.2,4.8][index]!
    trim.push({at:[118,y,z-6.9],scale:[21.5,.26,2.5],color:block.trim})
    for(const side of [-1,1]){
      const x=118+side*8.2
      posts.push({at:[x,y/2,z-7.5],scale:[.23,y,.24]})
      lights.push({at:[x, y-.19,z-6.5],scale:[2,.12,.28],color:0xffdfa9})
    }
    if(index===1){
      // Timber balcony above the lakeside arcade.
      for(let x=108;x<=128;x+=2)posts.push({at:[x,3.8,z-5.8],scale:[.09,1.2,.09]})
      trim.push({at:[118,4.4,z-5.8],scale:[20.5,.14,.16],color:block.trim})
    }else if(index===2){
      for(const x of [112,118,124]){
        trim.push({at:[x,12.5,z-14],scale:[1.64,7.4,1.64],color:0x904b36})
        for(const y of [14,15.8]) trim.push({at:[x,y,z-14],scale:[1.8,.72,1.8],color:0xe6d6bb})
        lights.push({at:[x,16.3,z-14],scale:[.24,.28,.24],color:0xff4331})
      }
    }else{
      for(let x=109;x<=127;x+=3) trim.push({at:[x,4.3,z-7.95],scale:[.24,1.65,.24],color:block.trim})
    }
  }
  if(inRow(-1278)){
    for(const side of [-1,1]){
      const x=spanX+side*6.7
      for(const offset of [-7,7]){
        posts.push({at:[x,3.6,-1278-center+offset],scale:[.48,7.2,.48]})
        lights.push({at:[x,7.3,-1278-center+offset],scale:[.5,.27,.5],color:0xff9755})
        if(side>0) posts.push({at:[spanX,6.7,-1278-center+offset],scale:[13.5,.46,.48]})
      }
      for(const y of [1.08,6.6]) posts.push({at:[x,y,-1278-center],scale:[.28,.22,16]})
    }
  }
}
