const profiles = {
  off:{mode:"off"},
  short:{mode:"crt",strength:14,halfLifeMs:6,tint:"native",protect:true,lines:15,mask:10,glow:7},
  retro:{mode:"crt",strength:28,halfLifeMs:55,tint:"native",protect:true,lines:30,mask:15,glow:12},
  pc:{mode:"crt",strength:10,halfLifeMs:8,tint:"native",protect:true,lines:20,mask:12,glow:8},
  arcade:{mode:"crt",strength:18,halfLifeMs:18,tint:"native",protect:true,lines:42,mask:23,glow:20},
  terminal:{mode:"crt",strength:42,halfLifeMs:140,tint:"green",protect:true,lines:28,mask:0,glow:22},
};

export const screenProfiles = Object.freeze(Object.fromEntries(
  Object.entries(profiles).map(([name,profile])=>[name,Object.freeze(profile)])
));

function integer(value,min,max,label) {
  if(!Number.isInteger(value)||value<min||value>max)throw new RangeError(`Invalid ${label}`);
}

const fields = {
  mode(value) {
    if(value!=="off" && value!=="crt") throw new RangeError("Invalid screen mode");
  },
  lines:value=>integer(value,0,100,"scanline strength"),
  mask:value=>integer(value,0,100,"mask strength"),
  glow:value=>integer(value,0,100,"glow strength"),
  strength:value=>integer(value,0,100,"screen strength"),
  halfLifeMs:value=>integer(value,1,250,"screen half-life"),
  tint(value) {
    if(!["native","green","amber"].includes(value)) throw new RangeError("Invalid screen tint");
  },
  protect(value) {
    if(typeof value!=="boolean") throw new TypeError("screen.protect must be boolean");
  },
};

export function validateScreenPatch(value) {
  for(const [key,setting] of Object.entries(value)) {
    if(!Object.hasOwn(fields,key))throw new RangeError(`Unknown screen field: ${key}`);
    fields[key](setting);
  }
}
